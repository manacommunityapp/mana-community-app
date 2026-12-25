import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import * as permissions from "../../../src/constants/permissions";

/**
 * Every screen of the app, read from the route files themselves.
 *
 * Nothing here is a hand-kept list: a screen added to `src/app/routes.tsx` (or a file it pulls in
 * from `src/app/routing`) is tested the next time the suite runs, with the guards written beside it.
 */

export interface Guard {
  permission?: string;
  anyPermissions?: string[];
  anyRoles?: string[];
  superAdminOnly?: boolean;
  adminOnly?: boolean;
  sportsAdminOnly?: boolean;
  vendorOnly?: boolean;
  requiredModule?: string;
  anyModules?: string[];
}

export interface Screen {
  /** As written in the route files, e.g. `/marketplace/:id`. */
  pattern: string;
  /** An address that matches it, e.g. `/marketplace/1`. */
  url: string;
  /** Guards from the outermost layout to the screen itself. */
  guards: Guard[];
  /** Where the address sends you, when it is only a redirect. */
  redirectTo?: string;
  /** Opens without signing in. */
  isPublic: boolean;
  /** First part of the address; used to group the tests. */
  area: string;
}

const APP_DIR = path.resolve(process.cwd(), "src/app");
const ROUTES_FILE = path.join(APP_DIR, "routes.tsx");

type Scope = Map<string, ts.Expression>;

function parse(file: string): { source: ts.SourceFile; scope: Scope } {
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const scope: Scope = new Map();
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.initializer) scope.set(declaration.name.text, declaration.initializer);
    }
  }
  return { source, scope };
}

function fail(node: ts.Node, what: string): never {
  const file = node.getSourceFile();
  const { line } = file.getLineAndCharacterOfPosition(node.getStart());
  throw new Error(`${path.relative(process.cwd(), file.fileName)}:${line + 1}: ${what}: ${node.getText().slice(0, 120)}`);
}

/** The value of a guard's setting: text, a permission constant, or a list of them. */
function valueOf(node: ts.Expression, scope: Scope): string | boolean | string[] {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isAsExpression(node)) return valueOf(node.expression, scope);
  if (ts.isIdentifier(node)) {
    const constant = (permissions as unknown as Record<string, unknown>)[node.text];
    if (typeof constant === "string") return constant;
    const local = scope.get(node.text);
    if (local) return valueOf(local, scope);
  }
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.flatMap((element) => valueOf(ts.isSpreadElement(element) ? element.expression : element, scope) as string | string[]);
  }
  return fail(node, "cannot read this guard setting");
}

function attributes(element: ts.JsxOpeningLikeElement, scope: Scope): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const attribute of element.attributes.properties) {
    if (!ts.isJsxAttribute(attribute)) continue;
    const { initializer } = attribute;
    const name = attribute.name.getText();
    if (!initializer) out[name] = true;
    else if (ts.isStringLiteral(initializer)) out[name] = initializer.text;
    else if (ts.isJsxExpression(initializer) && initializer.expression) out[name] = valueOf(initializer.expression, scope);
  }
  return out;
}

/** Follows an `element` through the wrappers that decide who gets in, down to the screen. */
function readElement(node: ts.Expression, scope: Scope): { guards: Guard[]; redirectTo?: string; signIn: boolean } {
  const result: { guards: Guard[]; redirectTo?: string; signIn: boolean } = { guards: [], signIn: false };
  const visit = (current: ts.Node): void => {
    if (ts.isParenthesizedExpression(current)) return visit(current.expression);
    const opening = ts.isJsxElement(current) ? current.openingElement : ts.isJsxSelfClosingElement(current) ? current : undefined;
    if (!opening) return;
    const tag = opening.tagName.getText();
    if (tag === "Navigate") result.redirectTo = String(attributes(opening, scope).to);
    if (tag === "PermissionGuard") result.guards.push(attributes(opening, scope) as Guard);
    if (tag === "RequireAuth") result.signIn = true;
    if (ts.isJsxElement(current)) current.children.forEach(visit);
  };
  visit(node);
  return result;
}

/** Values for the `:name` parts of an address. */
const SAMPLE_PARAMS: Record<string, string> = {
  tab: "doctors",
  token: "sample-token",
  code: "MHS",
  eventUuid: "00000000-0000-4000-8000-000000000001",
};

function sampleUrl(pattern: string): string {
  const url = pattern
    .split("/")
    .map((part) => (part === "*" ? "anything" : part.startsWith(":") ? (SAMPLE_PARAMS[part.replace(/^:|\?$/g, "")] ?? "1") : part))
    .join("/");
  return url || "/";
}

function join(parent: string, child: string): string {
  if (child.startsWith("/")) return child;
  return `${parent.replace(/\/$/, "")}/${child}`;
}

function importedRoutes(source: ts.SourceFile): Map<string, string> {
  const files = new Map<string, string>();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    if (!statement.moduleSpecifier.text.startsWith("./routing/")) continue;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const { name } of bindings.elements) files.set(name.text, path.join(APP_DIR, `${statement.moduleSpecifier.text}.tsx`));
  }
  return files;
}

export function readScreens(): Screen[] {
  const main = parse(ROUTES_FILE);
  const imports = importedRoutes(main.source);
  const screens: Screen[] = [];

  const visitRoute = (node: ts.Expression, scope: Scope, parent: { path: string; guards: Guard[]; signIn: boolean }): void => {
    if (ts.isIdentifier(node)) {
      const local = scope.get(node.text);
      if (local) return visitRoute(local, scope, parent);
      const file = imports.get(node.text);
      if (!file) return fail(node, "cannot find this group of routes");
      const imported = parse(file);
      return visitRoute(imported.scope.get(node.text) ?? fail(node, `not exported by ${file}`), imported.scope, parent);
    }
    if (!ts.isObjectLiteralExpression(node)) return fail(node, "cannot read this route");

    const fields = new Map<string, ts.Expression>();
    for (const property of node.properties) {
      if (!ts.isPropertyAssignment(property)) return fail(property, "cannot read this part of a route");
      fields.set(property.name.getText(), property.initializer);
    }
    const pathNode = fields.get("path");
    if (pathNode && !ts.isStringLiteralLike(pathNode)) return fail(pathNode, "the address is not plain text");
    const pattern = pathNode ? join(parent.path, (pathNode as ts.StringLiteralLike).text) : parent.path;
    const element = fields.get("element");
    const own = element ? readElement(element, scope) : { guards: [], signIn: false };
    const here = { path: pattern, guards: [...parent.guards, ...own.guards], signIn: parent.signIn || own.signIn };

    const children = fields.get("children");
    if (children) {
      if (!ts.isArrayLiteralExpression(children)) return fail(children, "cannot read these routes");
      children.elements.forEach((child) => visitRoute(child, scope, here));
      return;
    }
    if (!element && !fields.has("Component")) return fail(node, "this route shows nothing");
    const url = sampleUrl(pattern);
    screens.push({
      pattern: pattern || "/",
      url,
      guards: here.guards,
      redirectTo: "redirectTo" in own ? own.redirectTo : undefined,
      isPublic: !here.signIn && here.guards.length === 0,
      area: url.split("/")[1] || "home",
    });
  };

  const router = main.scope.get("router");
  if (!router || !ts.isCallExpression(router) || !ts.isArrayLiteralExpression(router.arguments[0])) throw new Error("routes.tsx no longer creates `router` from a list of routes");
  router.arguments[0].elements.forEach((route) => visitRoute(route, main.scope, { path: "", guards: [], signIn: false }));

  const seen = new Set<string>();
  return screens.filter(({ pattern }) => !seen.has(pattern) && seen.add(pattern));
}

export const SCREENS = readScreens();
