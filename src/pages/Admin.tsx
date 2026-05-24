import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useRoles, type AppRole } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import { Trash2, Check, X, ShieldOff, Shield, Home as HomeIcon, ExternalLink, Search, Pencil, ChevronDown, ChevronUp, UserX } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BEACH_ZONES } from "@/lib/constants";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { openWhatsApp } from "@/lib/whatsapp";

interface ProfileRow {
  user_id: string;
  full_name: string;
  phone_whatsapp: string;
  cedula: string;
  address: string;
  city: string;
  birth_date: string | null;
  emergency_contact: string;
  created_at: string;
}
interface RoleRow { user_id: string; role: AppRole; }
interface ApplicationRow {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  message: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}
interface PropertyRow {
  id: string;
  title: string;
  beach_zone: string;
  price_per_night: number;
  owner_id: string;
  is_active: boolean;
}

export default function Admin() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: rolesLoading } = useRoles();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [rolesMap, setRolesMap] = useState<Record<string, AppRole[]>>({});
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [propSearch, setPropSearch] = useState("");
  const [propZone, setPropZone] = useState<string>("all");
  const [deleteTarget, setDeleteTarget] = useState<PropertyRow | null>(null);
  const [deleteUserTarget, setDeleteUserTarget] = useState<ProfileRow | null>(null);
  const [expandedUser, setExpandedUser] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth");
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!rolesLoading && user && !isAdmin) navigate("/");
  }, [isAdmin, rolesLoading, user, navigate]);

  const load = async () => {
    const [p, r, a, pr] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name, phone_whatsapp, cedula, address, city, birth_date, emergency_contact, created_at").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id, role"),
      supabase.from("landlord_applications").select("*").order("created_at", { ascending: false }),
      supabase.from("properties").select("id, title, beach_zone, price_per_night, owner_id, is_active").order("created_at", { ascending: false }),
    ]);
    setProfiles((p.data as ProfileRow[]) ?? []);
    const map: Record<string, AppRole[]> = {};
    ((r.data as RoleRow[]) ?? []).forEach((row) => {
      map[row.user_id] = [...(map[row.user_id] ?? []), row.role];
    });
    setRolesMap(map);
    setApplications((a.data as ApplicationRow[]) ?? []);
    setProperties((pr.data as PropertyRow[]) ?? []);
  };

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  const updateApplicationStatus = async (id: string, status: "approved" | "rejected") => {
    const { error } = await supabase.from("landlord_applications").update({ status }).eq("id", id);
    if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    toast({ title: status === "approved" ? "Solicitud aprobada" : "Solicitud rechazada" });
    load();
  };

  const toggleRole = async (userId: string, role: AppRole, has: boolean) => {
    if (has) {
      const { error } = await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role);
      if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
      if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    }
    load();
  };

  const confirmDeleteProperty = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.from("properties").delete().eq("id", deleteTarget.id);
    setDeleteTarget(null);
    if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    toast({ title: "Propiedad eliminada" });
    load();
  };

  const confirmDeleteUser = async () => {
    if (!deleteUserTarget) return;
    const uid = deleteUserTarget.user_id;
    const [{ error: e1 }, { error: e2 }, { error: e3 }] = await Promise.all([
      supabase.from("user_roles").delete().eq("user_id", uid),
      supabase.from("landlord_applications").delete().eq("user_id", uid),
      supabase.from("profiles").delete().eq("user_id", uid),
    ]);
    setDeleteUserTarget(null);
    const err = e1 || e2 || e3;
    if (err) return toast({ title: "Error", description: err.message, variant: "destructive" });
    toast({ title: "Usuario eliminado" });
    load();
  };

  const togglePropertyActive = async (id: string, is_active: boolean) => {
    const { error } = await supabase.from("properties").update({ is_active: !is_active }).eq("id", id);
    if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    load();
  };

  if (authLoading || rolesLoading) return null;
  if (!isAdmin) return null;

  const clientes = profiles.filter((p) => (rolesMap[p.user_id] ?? []).includes("cliente") && !(rolesMap[p.user_id] ?? []).includes("arrendatario") && !(rolesMap[p.user_id] ?? []).includes("admin"));
  const arrendatarios = profiles.filter((p) => (rolesMap[p.user_id] ?? []).includes("arrendatario"));
  const admins = profiles.filter((p) => (rolesMap[p.user_id] ?? []).includes("admin"));
  const pendingApplications = applications.filter((a) => a.status === "pending");

  const renderUserRow = (p: ProfileRow) => {
    const userRoles = rolesMap[p.user_id] ?? [];
    const expanded = expandedUser === p.user_id;
    const isSelfAdmin = userRoles.includes("admin");
    return (
      <div key={p.user_id} className="rounded-lg border border-border p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{p.full_name || "(sin nombre)"}</p>
            {p.phone_whatsapp ? (
              <button
                type="button"
                onClick={() => openWhatsApp(`Hola, te contacto desde PlayasManabí sobre el usuario ${p.full_name || ""} (${p.phone_whatsapp}).`)}
                className="truncate text-xs text-palm hover:underline"
              >
                {p.phone_whatsapp}
              </button>
            ) : (
              <p className="truncate text-xs text-muted-foreground">sin teléfono</p>
            )}
            <div className="mt-1 flex flex-wrap gap-1">
              {userRoles.map((r) => (
                <Badge key={r} variant="secondary" className="text-xs">{r}</Badge>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Button size="sm" variant="outline" className="gap-1" onClick={() => setExpandedUser(expanded ? null : p.user_id)}>
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              <span className="text-xs">{expanded ? "Ocultar" : "Ver datos"}</span>
            </Button>
            {!isSelfAdmin && (
              <Button size="sm" variant="outline" className="gap-1" onClick={() => toggleRole(p.user_id, "arrendatario", userRoles.includes("arrendatario"))}>
                {userRoles.includes("arrendatario") ? <ShieldOff className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                <span className="text-xs">{userRoles.includes("arrendatario") ? "Quitar arrend." : "Hacer arrend."}</span>
              </Button>
            )}
            {!isSelfAdmin && (
              <Button size="sm" variant="destructive" className="gap-1" onClick={() => setDeleteUserTarget(p)}>
                <UserX className="h-3 w-3" />
                <span className="text-xs">Eliminar</span>
              </Button>
            )}
          </div>
        </div>
        {expanded && (
          <div className="mt-3 grid grid-cols-1 gap-2 border-t border-border pt-3 text-sm sm:grid-cols-2">
            <div><span className="text-muted-foreground">Cédula:</span> {p.cedula || "—"}</div>
            <div><span className="text-muted-foreground">Fecha nac.:</span> {p.birth_date || "—"}</div>
            <div className="sm:col-span-2"><span className="text-muted-foreground">Dirección:</span> {p.address || "—"}</div>
            <div><span className="text-muted-foreground">Ciudad:</span> {p.city || "—"}</div>
            <div><span className="text-muted-foreground">Contacto emergencia:</span> {p.emergency_contact || "—"}</div>
            <div className="sm:col-span-2 text-xs text-muted-foreground">Registrado: {new Date(p.created_at).toLocaleDateString()}</div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-6 font-display text-3xl font-bold">Panel de Administración</h1>

        <Tabs defaultValue="applications" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="applications">
              Solicitudes {pendingApplications.length > 0 && <Badge className="ml-2">{pendingApplications.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="clientes">Clientes ({clientes.length})</TabsTrigger>
            <TabsTrigger value="arrendatarios">Arrendatarios ({arrendatarios.length})</TabsTrigger>
            <TabsTrigger value="properties">Propiedades ({properties.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="applications" className="mt-6">
            <Card>
              <CardHeader><CardTitle className="text-lg">Solicitudes de arrendatarios</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {applications.length === 0 && <p className="text-sm text-muted-foreground">Sin solicitudes.</p>}
                {applications.map((a) => (
                  <div key={a.id} className="rounded-lg border border-border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{a.full_name}</p>
                        <button
                          type="button"
                          onClick={() => openWhatsApp(`Hola, te contacto desde PlayasManabí sobre la solicitud de ${a.full_name} (${a.phone}).`)}
                          className="text-xs text-palm hover:underline"
                        >
                          {a.phone}
                        </button>
                        {a.message && <p className="mt-1 text-sm">{a.message}</p>}
                      </div>
                      <Badge variant={a.status === "pending" ? "secondary" : a.status === "approved" ? "default" : "destructive"}>
                        {a.status}
                      </Badge>
                    </div>
                    {a.status === "pending" && (
                      <div className="mt-3 flex gap-2">
                        <Button size="sm" className="gap-1" onClick={() => updateApplicationStatus(a.id, "approved")}>
                          <Check className="h-4 w-4" /> Aprobar
                        </Button>
                        <Button size="sm" variant="destructive" className="gap-1" onClick={() => updateApplicationStatus(a.id, "rejected")}>
                          <X className="h-4 w-4" /> Rechazar
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="clientes" className="mt-6">
            <Card>
              <CardHeader><CardTitle className="text-lg">Clientes</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {clientes.length === 0 && <p className="text-sm text-muted-foreground">Sin clientes.</p>}
                {clientes.map(renderUserRow)}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="arrendatarios" className="mt-6">
            <Card>
              <CardHeader><CardTitle className="text-lg">Arrendatarios y administradores</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {arrendatarios.map(renderUserRow)}
                {admins.filter((a) => !arrendatarios.find((x) => x.user_id === a.user_id)).map(renderUserRow)}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="properties" className="mt-6">
            <Card>
              <CardHeader><CardTitle className="text-lg">Todas las propiedades</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Buscar departamento por nombre..."
                      value={propSearch}
                      onChange={(e) => setPropSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Select value={propZone} onValueChange={setPropZone}>
                    <SelectTrigger className="w-full sm:w-[220px]">
                      <SelectValue placeholder="Filtrar por playa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las playas</SelectItem>
                      {Object.entries(BEACH_ZONES).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {(() => {
                  const filtered = properties.filter((p) => {
                    const matchesText = p.title.toLowerCase().includes(propSearch.toLowerCase());
                    const matchesZone = propZone === "all" || p.beach_zone === propZone;
                    return matchesText && matchesZone;
                  });
                  if (filtered.length === 0) {
                    return <p className="text-sm text-muted-foreground">No se encontraron propiedades.</p>;
                  }
                  return filtered.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium flex items-center gap-2">
                        <HomeIcon className="h-4 w-4 text-muted-foreground" />
                        {p.title}
                        {!p.is_active && <Badge variant="secondary" className="text-xs">Inactiva</Badge>}
                      </p>
                      <p className="text-xs text-muted-foreground">{BEACH_ZONES[p.beach_zone] ?? p.beach_zone} · ${p.price_per_night}/noche</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => navigate(`/propiedad/${p.id}`)}>
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => navigate(`/admin/propiedad/${p.id}/editar`)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => togglePropertyActive(p.id, p.is_active)}>
                        {p.is_active ? "Desactivar" : "Activar"}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(p)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  ));
                })()}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta propiedad?</AlertDialogTitle>
            <AlertDialogDescription>
              Vas a eliminar <strong>{deleteTarget?.title}</strong>. Esta acción no se puede deshacer y se borrarán también sus reservas asociadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteProperty} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteUserTarget} onOpenChange={(open) => !open && setDeleteUserTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este usuario?</AlertDialogTitle>
            <AlertDialogDescription>
              Vas a eliminar a <strong>{deleteUserTarget?.full_name || "(sin nombre)"}</strong>. Se borrarán su perfil, roles y solicitudes. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteUser} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
