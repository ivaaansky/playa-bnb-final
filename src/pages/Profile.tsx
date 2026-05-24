import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import BookingsManager from "@/components/BookingsManager";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isArrendatario } = useRoles();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [cedula, setCedula] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [saving, setSaving] = useState(false);

  const accountTypeLabel = isAdmin
    ? "Administrador"
    : isArrendatario
    ? "Arrendatario"
    : "Cliente";

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth");
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("user_id", user.id).single().then(({ data }) => {
      if (data) {
        setFullName(data.full_name ?? "");
        setPhone(data.phone_whatsapp ?? "");
        setCedula((data as any).cedula ?? "");
        setAddress((data as any).address ?? "");
        setCity((data as any).city ?? "");
        setBirthDate((data as any).birth_date ?? "");
        setEmergencyContact((data as any).emergency_contact ?? "");
      }
    });
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    if (!fullName.trim()) {
      toast({ title: "Falta tu nombre completo", variant: "destructive" });
      return;
    }
    if (!isAdmin && !/^\d{7,15}$/.test(phone.replace(/\D/g, ""))) {
      toast({ title: "WhatsApp inválido", description: "Usa formato con código de país, ej: 593999999999", variant: "destructive" });
      return;
    }
    if (!isAdmin && cedula && !/^[0-9A-Za-z\-]{5,20}$/.test(cedula.trim())) {
      toast({ title: "Cédula inválida", variant: "destructive" });
      return;
    }
    setSaving(true);
    const payload: any = { full_name: fullName.trim() };
    if (!isAdmin) {
      payload.phone_whatsapp = phone.trim();
      payload.cedula = cedula.trim();
      payload.address = address.trim();
      payload.city = city.trim();
      payload.birth_date = birthDate || null;
      payload.emergency_contact = emergencyContact.trim();
    }
    const { error } = await supabase.from("profiles").update(payload).eq("user_id", user.id);
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "¡Perfil actualizado!" });
    }
  };

  if (authLoading) return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto max-w-2xl px-4 py-12 space-y-8">
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Mi Perfil</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Nombre completo</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={100} />
            </div>
            {!isAdmin && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Cédula / Documento</Label>
                    <Input value={cedula} onChange={(e) => setCedula(e.target.value)} placeholder="1712345678" maxLength={20} />
                  </div>
                  <div>
                    <Label>Fecha de nacimiento</Label>
                    <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>WhatsApp (con código de país, ej: 593999999999)</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="593999999999" maxLength={20} />
                </div>
                <div>
                  <Label>Dirección</Label>
                  <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Av. principal y calle..." maxLength={200} />
                </div>
                <div>
                  <Label>Ciudad</Label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Quito, Manta, ..." maxLength={80} />
                </div>
                <div>
                  <Label>Contacto de emergencia (nombre y teléfono)</Label>
                  <Input value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} placeholder="Ana Pérez · 593999111222" maxLength={150} />
                </div>
              </>
            )}
            <div>
              <Label>Tipo de cuenta</Label>
              <div className="mt-1 flex h-10 items-center rounded-md border border-input bg-muted px-3">
                <Badge variant="secondary">{accountTypeLabel}</Badge>
              </div>
            </div>
            <Button onClick={handleSave} disabled={saving} className="w-full bg-gradient-ocean text-primary-foreground">
              {saving ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </CardContent>
        </Card>

        {!isAdmin && <BookingsManager />}
      </div>
    </div>
  );
}
