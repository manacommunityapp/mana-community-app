import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const routesRoot = path.join(root, "src/app");
const routingRoot = path.join(routesRoot, "routing");
const inputFiles = [
  path.join(routesRoot, "routes.tsx"),
  ...fs.readdirSync(routingRoot)
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => path.join(routingRoot, file)),
];

const sourceFiles = inputFiles.map((file) => ({
  file,
  source: ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX),
}));
const routeBindings = new Map();
const sourceCache = new Map();
const moduleResolutionCache = new Map();
const componentModuleCache = new Map();
const serviceImportCache = new Map();
const serviceDependencyCache = new Map();
const contextDependencyCache = new Map();

function resolveModule(fromFile, specifier) {
  if (!specifier.startsWith(".")) return "";
  const cacheKey = `${fromFile}:${specifier}`;
  if (moduleResolutionCache.has(cacheKey)) return moduleResolutionCache.get(cacheKey);
  const base = path.resolve(path.dirname(fromFile), specifier);
  const candidates = [base, ...[".tsx", ".ts", ".jsx", ".js"].map((extension) => `${base}${extension}`), ...["index.tsx", "index.ts", "index.jsx", "index.js"].map((name) => path.join(base, name))];
  const resolved = candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
  const result = resolved ? path.relative(root, resolved).replaceAll("\\", "/") : "";
  moduleResolutionCache.set(cacheKey, result);
  return result;
}

function sourceFor(relativeFile) {
  if (!relativeFile) return undefined;
  if (!sourceCache.has(relativeFile)) {
    const absolute = path.join(root, relativeFile);
    sourceCache.set(relativeFile, fs.existsSync(absolute)
      ? ts.createSourceFile(absolute, fs.readFileSync(absolute, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
      : undefined);
  }
  return sourceCache.get(relativeFile);
}

function resolveLocalImport(sourceFile, specifier) {
  let resolved = resolveModule(sourceFile, specifier);
  if (!resolved && specifier.startsWith("@/")) {
    resolved = resolveModule(path.join(root, "src/alias.ts"), `./${specifier.slice(2)}`);
  }
  return resolved;
}

function componentModules(source) {
  if (componentModuleCache.has(source.fileName)) return componentModuleCache.get(source.fileName);
  const modules = new Map();
  if (!source) return modules;
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) {
      modules.set(statement.name.text, path.relative(root, source.fileName).replaceAll("\\", "/"));
    }
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const modulePath = resolveModule(source.fileName, statement.moduleSpecifier.text);
      if (modulePath && statement.importClause) {
        const clause = statement.importClause;
        if (clause.name) modules.set(clause.name.text, modulePath);
        const bindings = clause.namedBindings;
        if (bindings && ts.isNamedImports(bindings)) {
          for (const element of bindings.elements) modules.set(element.name.text, modulePath);
        }
      }
    }
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || !declaration.initializer || !ts.isCallExpression(declaration.initializer)) continue;
      const call = declaration.initializer;
      if (!ts.isIdentifier(call.expression) || call.expression.text !== "lazyRoute") continue;
      const arrow = call.arguments[0];
      if (!arrow || !ts.isArrowFunction(arrow) || !ts.isCallExpression(arrow.body) || arrow.body.arguments.length === 0) continue;
      const importCall = arrow.body;
      if ((ts.isIdentifier(importCall.expression) && importCall.expression.text === "import" || importCall.expression.kind === ts.SyntaxKind.ImportKeyword) && ts.isStringLiteral(importCall.arguments[0])) {
        const modulePath = resolveModule(source.fileName, importCall.arguments[0].text);
        if (modulePath) modules.set(declaration.name.text, modulePath);
      }
    }
  }
  componentModuleCache.set(source.fileName, modules);
  return modules;
}

function moduleServiceImports(modulePath) {
  if (serviceImportCache.has(modulePath)) return serviceImportCache.get(modulePath);
  const source = sourceFor(modulePath);
  if (!source) return "";
  const imports = new Set();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const specifier = statement.moduleSpecifier.text;
    const resolved = resolveModule(source.fileName, specifier);
    if (/(^|\/)services\//i.test(resolved) || /(^|\/)services\//i.test(specifier)) imports.add(resolved || specifier);
  }
  const result = [...imports].sort().join(" | ");
  serviceImportCache.set(modulePath, result);
  return result;
}

function moduleServiceDependencies(modulePath, visiting = new Set()) {
  if (!modulePath || visiting.has(modulePath)) return new Set();
  if (serviceDependencyCache.has(modulePath)) return new Set(serviceDependencyCache.get(modulePath));
  const nextVisiting = new Set(visiting).add(modulePath);
  const source = sourceFor(modulePath);
  const dependencies = new Set();
  if (source) {
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      const specifier = statement.moduleSpecifier.text;
      const resolved = resolveLocalImport(source.fileName, specifier);
      if (!resolved) continue;
      if (/(^|\/)services\//i.test(resolved)) dependencies.add(resolved);
      else for (const dependency of moduleServiceDependencies(resolved, nextVisiting)) dependencies.add(dependency);
    }
  }
  serviceDependencyCache.set(modulePath, [...dependencies]);
  return dependencies;
}

function moduleContextDependencies(modulePath, visiting = new Set()) {
  if (!modulePath || visiting.has(modulePath)) return new Set();
  if (contextDependencyCache.has(modulePath)) return new Set(contextDependencyCache.get(modulePath));
  const nextVisiting = new Set(visiting).add(modulePath);
  const source = sourceFor(modulePath);
  const dependencies = new Set();
  if (source) {
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      const resolved = resolveLocalImport(source.fileName, statement.moduleSpecifier.text);
      if (!resolved) continue;
      if (/(^|\/)contexts\//i.test(resolved)) dependencies.add(resolved);
      if (!/(^|\/)services\//i.test(resolved)) {
        for (const dependency of moduleContextDependencies(resolved, nextVisiting)) dependencies.add(dependency);
      }
    }
  }
  contextDependencyCache.set(modulePath, [...dependencies]);
  return dependencies;
}

function propName(node) {
  if (ts.isIdentifier(node) || ts.isStringLiteral(node)) return node.text;
  return undefined;
}

function properties(node) {
  return ts.isObjectLiteralExpression(node)
    ? node.properties.filter(ts.isPropertyAssignment)
    : [];
}

function property(node, name) {
  return properties(node).find((item) => propName(item.name) === name)?.initializer;
}

function literalPath(node) {
  if (!node) return "";
  if (ts.isStringLiteralLike(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  return node.getText();
}

for (const { source } of sourceFiles) {
  function collectBindings(node) {
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isIdentifier(node.name) && ts.isObjectLiteralExpression(node.initializer)) {
      const hasRouteShape = properties(node.initializer).some((item) => ["path", "index", "children", "Component", "element"].includes(propName(item.name)));
      if (hasRouteShape) routeBindings.set(node.name.text, { node: node.initializer, source });
    }
    ts.forEachChild(node, collectBindings);
  }
  collectBindings(source);
}

function joinRoutePath(parent, child, isIndex) {
  if (isIndex || !child) return parent || "/";
  if (child.startsWith("/")) return child;
  const base = parent === "/" ? "" : (parent || "").replace(/\/$/, "");
  return `${base}/${child}`.replace(/\/+/g, "/");
}

function jsxInformation(node) {
  const guards = new Map();
  const components = new Set();
  const ignored = new Set(["Suspense", "Outlet", "Navigate", "Fragment", "ErrorBoundary"]);

  function visit(current) {
    if (ts.isJsxOpeningElement(current) || ts.isJsxSelfClosingElement(current)) {
      const tag = current.tagName.getText();
      const attrs = current.attributes.properties
        .map((attr) => attr.getText())
        .join(" ");
      if (/Guard$/.test(tag) || ["RequireAuth", "TenantGuard", "ProtectedRoute"].includes(tag)) {
        guards.set(tag, attrs);
      } else if (!ignored.has(tag) && /^[A-Z]/.test(tag)) {
        components.add(tag);
      }
    }
    ts.forEachChild(current, visit);
  }

  if (node) visit(node);
  return { guards: [...guards.entries()], components: [...components] };
}

function candidatePortal(routePath, guardText, componentText) {
  const p = routePath.toLowerCase();
  const text = `${guardText} ${componentText}`.toLowerCase();
  if (/superadminonly/.test(text) || /^\/(admin\/(business|audit-logs))/.test(p)) return "super-admin";
  if (/^\/(vendor-portal|vendor-admin|vendor-marketplace)(\/|$)/.test(p)) return "vendor";
  if (/^\/sports(\/|$)/.test(p)) return "sports (review resident/admin split)";
  if (/^\/(visitors|gate|parcels|access|staff|parking|guards|safety)(\/|$)/.test(p)) return "operations";
  if (/^\/(healthcare|healthguard)(\/|$)/.test(p)) return "healthcare";
  if (/^\/home-services(\/|$)/.test(p) && /requirements|schedule|payments|leaves|packages|admin|worker|technician/.test(p)) return "service-provider (review customer/provider split)";
  if (/^\/(admin|community|finance|hrm)(\/|$)/.test(p) || (p.startsWith("/events") && /adminonly|manage_event|view_event_admin/.test(text))) return "community-admin (review mixed routes)";
  if (/^\/(feed|marketplace|profile|my-mana|my-account|bookings|activities|notifications|chat|notices)(\/|$)/.test(p)) return "resident (review)";
  if (/^\/events(\/|$)/.test(p)) return "resident (review event access)";
  if (p === "/") return "shared-shell";
  return "unassigned (review ownership)";
}

const rows = [];
const visited = new Set();

function expandRoute(expression, parentPath, source, stack = [], inheritedGuards = []) {
  if (ts.isArrayLiteralExpression(expression)) {
    for (const item of expression.elements) expandRoute(item, parentPath, source, stack, inheritedGuards);
    return;
  }
  if (ts.isSpreadElement(expression)) {
    expandRoute(expression.expression, parentPath, source, stack, inheritedGuards);
    return;
  }
  if (ts.isIdentifier(expression)) {
    const binding = routeBindings.get(expression.text);
    if (binding && !stack.includes(expression.text)) {
      expandRoute(binding.node, parentPath, binding.source, [...stack, expression.text], inheritedGuards);
    }
    return;
  }
  if (!ts.isObjectLiteralExpression(expression)) return;

  const pathNode = property(expression, "path");
  const indexNode = property(expression, "index");
  const routePath = joinRoutePath(parentPath, literalPath(pathNode), Boolean(indexNode?.kind === ts.SyntaxKind.TrueKeyword));
  const componentNode = property(expression, "Component");
  const elementNode = property(expression, "element");
  const componentNames = componentNode ? [componentNode.getText()] : [];
  const jsx = jsxInformation(elementNode);
  const directGuards = jsx.guards.map(([name, attributes]) => ({ routePath, name, attributes }));
  const effectiveGuards = [...inheritedGuards, ...directGuards];
  const components = [...new Set([...componentNames, ...jsx.components])];
  const componentMap = componentModules(source);
  const componentSources = [...new Set(components.map((name) => componentMap.get(name)).filter(Boolean))];
  const routeFile = path.relative(root, source.fileName).replaceAll("\\", "/");
  // Local wrappers live in the router file itself. Recording that source is
  // useful, but traversing imports from it would attribute every route module
  // to each wrapper and make its dependency list misleading.
  const dependencySources = componentSources.filter((modulePath) => modulePath !== routeFile);
  const serviceImports = [...new Set(dependencySources.flatMap((modulePath) => moduleServiceImports(modulePath).split(" | ").filter(Boolean)))].sort();
  const serviceDependencies = [...new Set(dependencySources.flatMap((modulePath) => [...moduleServiceDependencies(modulePath)]))].sort();
  const contextDependencies = [...new Set(dependencySources.flatMap((modulePath) => [...moduleContextDependencies(modulePath)]))].sort();
  const guardText = effectiveGuards.map(({ name, attributes }) => `${name} ${attributes}`).join("; ");
  const pos = source.getLineAndCharacterOfPosition(expression.getStart(source));
  const key = `${routeFile}:${pos.line + 1}:${routePath}`;

  if (!visited.has(key) && (pathNode || indexNode || elementNode || componentNode)) {
    visited.add(key);
    rows.push({
      route_path: routePath,
      source_file: routeFile,
      line: pos.line + 1,
      component: components.join(" | "),
      component_source: componentSources.join(" | "),
      service_imports: serviceImports.join(" | "),
      service_dependencies: serviceDependencies.join(" | "),
      context_dependencies: contextDependencies.join(" | "),
      guards: jsx.guards.map(([name]) => name).join(" | "),
      guard_attributes: jsx.guards.map(([name, attributes]) => `${name} ${attributes}`).join("; "),
      inherited_guards: inheritedGuards.map(({ name }) => name).join(" | "),
      inherited_guard_attributes: inheritedGuards.map(({ name, attributes }) => `${name} ${attributes}`).join("; "),
      effective_guard_attributes: guardText,
      guard_inheritance_source: [...new Set(inheritedGuards.map(({ routePath: ancestorPath }) => ancestorPath))].join(" | "),
      suggested_portal: candidatePortal(routePath, guardText, components.join(" ")),
      api_review: "pending",
      url_compatibility: "pending",
      human_review: "required",
    });
  }

  const children = property(expression, "children");
  if (children) expandRoute(children, routePath, source, stack, effectiveGuards);
}

for (const { source } of sourceFiles) {
  function findRouter(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "createBrowserRouter") {
      const routes = node.arguments[0];
      if (routes) expandRoute(routes, "", source);
    }
    ts.forEachChild(node, findRouter);
  }
  findRouter(source);
}

rows.sort((a, b) => a.route_path.localeCompare(b.route_path) || a.source_file.localeCompare(b.source_file) || a.line - b.line);
const columns = ["route_path", "source_file", "line", "component", "component_source", "service_imports", "service_dependencies", "context_dependencies", "guards", "guard_attributes", "inherited_guards", "inherited_guard_attributes", "effective_guard_attributes", "guard_inheritance_source", "suggested_portal", "api_review", "url_compatibility", "human_review"];
const csv = [columns.join(","), ...rows.map((row) => columns.map((key) => `"${String(row[key] ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const outputDir = path.join(root, "docs/architecture/multi-portal");
fs.mkdirSync(outputDir, { recursive: true });
const output = path.join(outputDir, "route-inventory.csv");
fs.writeFileSync(output, `${csv}\n`, "utf8");

const ownershipGroups = new Map();
for (const row of rows) {
  const name = row.suggested_portal;
  const group = ownershipGroups.get(name) ?? { routes: 0, resolved: 0, withServices: 0, withContexts: 0, inheritedGuarded: 0, unguarded: 0 };
  group.routes += 1;
  if (row.component_source) group.resolved += 1;
  if (row.service_dependencies) group.withServices += 1;
  if (row.context_dependencies) group.withContexts += 1;
  if (row.inherited_guards) group.inheritedGuarded += 1;
  if (!row.effective_guard_attributes) group.unguarded += 1;
  ownershipGroups.set(name, group);
}
const summaryRows = [...ownershipGroups.entries()]
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([name, group]) => `| ${name} | ${group.routes} | ${group.resolved} | ${group.withServices} | ${group.withContexts} | ${group.inheritedGuarded} | ${group.unguarded} |`);
const summary = [
  "# Route Ownership Review Snapshot",
  "",
  `Generated from ${path.relative(root, output).replaceAll("\\", "/")}. Candidate ownership is heuristic; none of these rows is approved for extraction until route permissions, tenant scope, API behavior, and URL compatibility are reviewed.`,
  "",
  "| Suggested portal | Routes | Component source resolved | Routes with service dependencies | Routes with context dependencies | Inheriting guards | No route guard detected |",
  "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ...summaryRows,
  "",
  "`unassigned (review ownership)` routes have no confident path or guard match. `No route guard detected` only means no guard was present in that route's ancestor chain; it is not proof that the page is public or safe. Review application-level auth, route entry behavior, and backend authorization too. Review unassigned routes explicitly before deciding which application owns them. The CSV remains the route-level source of truth.",
  "",
].join("\n");
const summaryOutput = path.join(outputDir, "route-ownership-summary.md");
fs.writeFileSync(summaryOutput, summary, "utf8");
console.log(`Wrote ${rows.length} route records and ownership summary to ${path.relative(root, outputDir)}`);
