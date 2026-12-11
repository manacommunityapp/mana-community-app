import { useState, useEffect, useCallback } from "react";
import {
  Refrigerator, Plus, AlertTriangle, ShoppingCart,
  Search, Package, BarChart3, Apple, Clock, CheckCircle2
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Skeleton } from "../ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Label } from "../ui/label";
import { Progress } from "../ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import type { PantryItem, PantryAlert, ShoppingList } from "../../../types/food";
import { foodPantryService } from "../../../services/food/foodPantryService";
import { toast } from "sonner";

function freshnessColor(days?: number): string {
  if (days === undefined) return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
  if (days < 0) return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
  if (days <= 3) return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
  if (days <= 7) return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400";
  return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
}

function freshnessLabel(days?: number): string {
  if (days === undefined) return "No expiry";
  if (days < 0) return "Expired";
  if (days === 0) return "Expires today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

const locationIcons: Record<string, string> = {
  FRIDGE: "bg-blue-50 dark:bg-blue-950/30",
  FREEZER: "bg-cyan-50 dark:bg-cyan-950/30",
  PANTRY: "bg-amber-50 dark:bg-amber-950/30",
  COUNTER: "bg-green-50 dark:bg-green-950/30",
};

export function SmartPantry() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [items, setItems] = useState<PantryItem[]>([]);
  const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>([]);
  const [alerts, setAlerts] = useState<PantryAlert[]>([]);
  const [activeTab, setActiveTab] = useState("inventory");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterLocation, setFilterLocation] = useState("ALL");
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [shoppingDraft, setShoppingDraft] = useState({ name: "", quantity: "1", unit: "pcs" });
  const [form, setForm] = useState({ itemName: "", category: "", quantity: "1", unit: "pcs", purchaseDate: "", expiryDate: "", storageLocation: "PANTRY" });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [nextItems, nextLists, nextAlerts] = await Promise.all([
        foodPantryService.getItems(), foodPantryService.getShoppingLists(), foodPantryService.getAlerts(),
      ]);
      setItems(nextItems ?? []);
      setShoppingLists(nextLists ?? []);
      setAlerts(nextAlerts ?? []);
      setLoadError(null);
    } catch {
      setLoadError("Pantry data could not be loaded. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  const runAction = async (action: () => Promise<unknown>, successMessage: string) => {
    try { await action(); toast.success(successMessage); await loadData(); }
    catch { toast.error("The pantry update failed. Please try again."); }
  };

  const submitItem = async () => {
    if (!form.itemName.trim() || Number(form.quantity) <= 0) return;
    await runAction(() => foodPantryService.addItem({ ...form, itemName: form.itemName.trim(), category: form.category || undefined, quantity: Number(form.quantity), purchaseDate: form.purchaseDate || undefined, expiryDate: form.expiryDate || undefined }), "Pantry item added");
    setAddItemOpen(false);
    setForm({ itemName: "", category: "", quantity: "1", unit: "pcs", purchaseDate: "", expiryDate: "", storageLocation: "PANTRY" });
  };

  const createList = async () => {
    if (!newListName.trim()) return;
    await runAction(() => foodPantryService.createShoppingList({ name: newListName.trim() }), "Shopping list created");
    setNewListName("");
  };

  const addShoppingItem = async (listId: number) => {
    if (!shoppingDraft.name.trim() || Number(shoppingDraft.quantity) <= 0) return;
    await runAction(() => foodPantryService.addShoppingListItem(listId, { itemName: shoppingDraft.name.trim(), quantity: Number(shoppingDraft.quantity), unit: shoppingDraft.unit, isPurchased: false }), "Shopping item added");
    setShoppingDraft({ name: "", quantity: "1", unit: "pcs" });
  };

  const filteredItems = items.filter((item) => {
    const matchesSearch = item.itemName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLocation = filterLocation === "ALL" || item.storageLocation === filterLocation;
    return matchesSearch && matchesLocation;
  });

  const itemsWithExpiry = items.filter((item) => item.daysUntilExpiry !== undefined && item.daysUntilExpiry !== null);
  const expiredCount = itemsWithExpiry.filter((i) => (i.daysUntilExpiry ?? 0) < 0).length;
  const expiringSoonCount = itemsWithExpiry.filter((i) => (i.daysUntilExpiry ?? 0) >= 0 && (i.daysUntilExpiry ?? 0) <= 3).length;
  const activeShoppingCount = shoppingLists.flatMap((list) => list.items ?? []).filter((item) => !item.isPurchased).length;

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64 rounded-lg" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Smart Pantry</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Track inventory, reduce waste, shop smarter</p>
        </div>
        <Button className="bg-orange-600 hover:bg-orange-700 text-white gap-2" onClick={() => setAddItemOpen(true)}>
          <Plus className="w-4 h-4" /> Add Item
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Items", value: items.length, icon: Package, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950/30" },
          { label: "Expiring Soon", value: expiringSoonCount, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-50 dark:bg-yellow-950/30" },
          { label: "Expired", value: expiredCount, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50 dark:bg-red-950/30" },
          { label: "Shopping List", value: activeShoppingCount, icon: ShoppingCart, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-950/30" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className={`w-10 h-10 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                  <Icon className={`w-5 h-5 ${s.color}`} />
                </div>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.label}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Alerts */}
      {loadError && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{loadError}<Button variant="link" onClick={() => void loadData()}>Retry</Button></div>}
      {alerts.filter((a) => !a.isRead).length > 0 && (
        <Card className="border-0 shadow-sm border-l-4 border-l-amber-500">
          <CardContent className="p-4 space-y-2">
            {alerts.filter((a) => !a.isRead).map((alert) => (
              <div key={alert.id} className="flex items-center gap-3 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/20">
                <AlertTriangle className={`w-4 h-4 flex-shrink-0 ${alert.alertType === "EXPIRED" ? "text-red-500" : "text-amber-500"}`} />
                <span className="text-sm flex-1">{alert.message}</span>
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => void runAction(() => foodPantryService.markAlertRead(alert.id), "Alert dismissed")}>Dismiss</Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-100 dark:bg-slate-800">
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="shopping">Shopping List</TabsTrigger>
          <TabsTrigger value="stats">Waste Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="inventory" className="mt-4 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input placeholder="Search items..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 text-sm" />
            </div>
            <Select value={filterLocation} onValueChange={setFilterLocation}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Locations</SelectItem>
                <SelectItem value="FRIDGE">Fridge</SelectItem>
                <SelectItem value="FREEZER">Freezer</SelectItem>
                <SelectItem value="PANTRY">Pantry</SelectItem>
                <SelectItem value="COUNTER">Counter</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            {filteredItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:shadow-sm transition-all">
                <div className="flex items-center gap-3 flex-1">
                  <div className={`w-10 h-10 rounded-lg ${locationIcons[item.storageLocation]} flex items-center justify-center`}>
                    <Refrigerator className="w-4 h-4 text-slate-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{item.itemName}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">{item.quantity} {item.unit}</span>
                      <Badge variant="outline" className="text-[10px]">{item.storageLocation}</Badge>
                      {item.category && <span className="text-xs text-slate-400">{item.category}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={`text-[10px] ${freshnessColor(item.daysUntilExpiry)}`}>
                    {freshnessLabel(item.daysUntilExpiry)}
                  </Badge>
                  <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => void runAction(() => foodPantryService.consumeItem(item.id, item.quantity), "Item marked consumed")}>
                    <CheckCircle2 className="mr-1 h-4 w-4" /> Consume
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="shopping" className="mt-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
              <CardTitle className="text-base">Shopping lists</CardTitle>
              <CardDescription>Lists and item purchase status from your account</CardDescription>
              </div>
              <div className="flex gap-2"><Input aria-label="New shopping list name" placeholder="List name" value={newListName} onChange={(event) => setNewListName(event.target.value)} className="h-8 w-36" /><Button variant="outline" size="sm" className="gap-2" onClick={() => void createList()}><Plus className="w-3 h-3" /> Create</Button></div>
            </CardHeader>
            <CardContent className="space-y-2">
              {shoppingLists.map((list) => <section key={list.id} className="rounded-lg border p-3"><h3 className="font-semibold">{list.name}</h3>{(list.items ?? []).map((item) => (
                <div key={item.id} className={`mt-2 flex items-center justify-between p-3 rounded-lg ${item.isPurchased ? "bg-green-50 dark:bg-green-950/10 opacity-70" : "bg-slate-50 dark:bg-slate-800/50"}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${item.isPurchased ? "border-green-500 bg-green-500" : "border-slate-300 dark:border-slate-600"}`}>
                      {item.isPurchased && <CheckCircle2 className="w-4 h-4 text-white" />}
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${item.isPurchased ? "line-through text-slate-400" : ""}`}>{item.itemName}</p>
                      <p className="text-xs text-slate-400">{item.quantity} {item.unit} - {item.category}</p>
                    </div>
                  </div>
                  {item.isPurchased ? <Badge variant="outline">Purchased</Badge> : <Button size="sm" variant="outline" onClick={() => void runAction(() => foodPantryService.markPurchased(list.id, item.id), "Item marked purchased")}>Mark purchased</Button>}
                </div>
              ))}<div className="mt-3 flex flex-wrap gap-2"><Input aria-label={`Add an item to ${list.name}`} placeholder="Item name" value={shoppingDraft.name} onChange={(event) => setShoppingDraft({ ...shoppingDraft, name: event.target.value })} className="h-8 min-w-36 flex-1" /><Input aria-label="Item quantity" type="number" min="0.01" step="any" value={shoppingDraft.quantity} onChange={(event) => setShoppingDraft({ ...shoppingDraft, quantity: event.target.value })} className="h-8 w-20" /><Input aria-label="Item unit" value={shoppingDraft.unit} onChange={(event) => setShoppingDraft({ ...shoppingDraft, unit: event.target.value })} className="h-8 w-20" /><Button size="sm" variant="outline" onClick={() => void addShoppingItem(list.id)}>Add item</Button></div></section>)}
              {!shoppingLists.length && <p className="py-6 text-center text-sm text-slate-500">No shopping lists yet.</p>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-500" /> Expiry &amp; Stock Risk
                </CardTitle>
                <CardDescription>Current inventory and recorded expiry dates</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { label: "Items tracked", value: items.length, total: Math.max(1, items.length), color: "bg-blue-500" },
                  { label: "Expired items", value: expiredCount, total: Math.max(1, itemsWithExpiry.length), color: "bg-red-500" },
                  { label: "Expiring in 3 days", value: expiringSoonCount, total: Math.max(1, itemsWithExpiry.length), color: "bg-amber-500" },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">{stat.label}</span>
                    <span className="text-sm font-bold">{stat.value}</span>
                    </div>
                    <Progress value={(stat.value / stat.total) * 100} className="h-2" />
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Apple className="w-4 h-4 text-red-500" /> Waste Reduction
                </CardTitle>
                <CardDescription>Your waste score</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-4">
                  <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-amber-50 dark:bg-amber-950/20 mb-3">
                    <span className="text-3xl font-bold text-amber-700 dark:text-amber-400">{itemsWithExpiry.length ? Math.round(((itemsWithExpiry.length - expiredCount) / itemsWithExpiry.length) * 100) : "—"}{itemsWithExpiry.length ? "%" : ""}</span>
                  </div>
                  <p className="text-sm font-semibold">Not expired</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Share of items with an expiry date that are not past it</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-center mt-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Waste analytics</p>
                  <p className="text-sm font-semibold">No verified waste or savings data is available yet.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Add Item Dialog */}
      <Dialog open={addItemOpen} onOpenChange={setAddItemOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Pantry Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm">Item Name</Label>
              <Input placeholder="e.g., Basmati Rice" className="text-sm" value={form.itemName} onChange={(event) => setForm({ ...form, itemName: event.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Category (optional)</Label>
              <Input placeholder="e.g., Grains" className="text-sm" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm">Quantity</Label>
                <Input type="number" min="0.01" step="any" placeholder="1" className="text-sm" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm">Unit</Label>
                  <Select value={form.unit} onValueChange={(unit) => setForm({ ...form, unit })}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{["kg", "g", "litre", "ml", "pack", "pcs", "bunch", "dozen"].map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                  </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm">Purchase Date</Label>
                <Input type="date" className="text-sm" value={form.purchaseDate} onChange={(event) => setForm({ ...form, purchaseDate: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm">Expiry Date</Label>
                <Input type="date" className="text-sm" value={form.expiryDate} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Storage Location</Label>
              <Select value={form.storageLocation} onValueChange={(storageLocation) => setForm({ ...form, storageLocation })}>
                <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FRIDGE">Fridge</SelectItem>
                  <SelectItem value="FREEZER">Freezer</SelectItem>
                  <SelectItem value="PANTRY">Pantry</SelectItem>
                  <SelectItem value="COUNTER">Counter</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white" disabled={!form.itemName.trim()} onClick={() => void submitItem()}>Add to Pantry</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
