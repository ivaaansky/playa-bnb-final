import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import { CheckCircle2, Clock, XCircle } from "lucide-react";

type Status = "pending" | "approved" | "rejected";

export default function WorkWithUsApply() {
  const { user, loading: authLoading } = useAuth();
  const { isArrendatario, isAdmin, loading: rolesLoading } = useRoles();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [cedula, setCedula] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [message, setMessage] = useState("");
  const [existing, setExisting] = useState<{ status: Status } | null>(null);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth", { state: { redirectTo: "/trabaja-con-nosotros" } });
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("landlord_applications")
      .select("status")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setExisting({ status: data.status as Status });
        setLoaded(true);
      });
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!/^\d{7,15}$/.test(phone.replace(/\D/g, ""))) {
      toast({ title: "WhatsApp inválido", description: "Formato: 593999999999", variant: "destructive" });
      return;
    }
    if (!/^[0-9A-Za-z\-]{5,20}$/.test(cedula.trim())) {
      toast({ title: "Cédula inválida", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("landlord_applications").insert({
      user_id: user.id,
      full_name: fullName,
      phone,
      cedula: cedula.trim(),
      address: address.trim(),
      city: city.trim(),
      birth_date: birthDate || null,
      message,
    });
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "¡Solicitud enviada!", description: "Un administrador la revisará pronto." });
      setExisting({ status: "pending" });
    }
  };

  if (authLoading || rolesLoading || !loaded) return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto max-w-2xl px-4 py-12">
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Trabaja con nosotros</CardTitle>
            <p className="text-sm text-muted-foreground">
              Conviértete en arrendatario para publicar tus propiedades en PlayasManabí.
            </p>
          </CardHeader>
          <CardContent>
            {isArrendatario || isAdmin ? (
              <div className="flex flex-col items-center gap-4 py-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-primary" />
                <p className="text-lg font-medium">Ya eres arrendatario</p>
                <Button onClick={() => navigate("/publicar")} className="bg-gradient-ocean text-primary-foreground">
                  Publicar propiedad
                </Button>
              </div>
            ) : existing?.status === "pending" ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <Clock className="h-12 w-12 text-sunset" />
                <p className="text-lg font-medium">Solicitud en revisión</p>
                <p className="text-sm text-muted-foreground">Un administrador la revisará pronto.</p>
              </div>
            ) : existing?.status === "rejected" ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <XCircle className="h-12 w-12 text-destructive" />
                <p className="text-lg font-medium">Solicitud rechazada</p>
                <p className="text-sm text-muted-foreground">Contacta al administrador para más información.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="fullName">Nombre completo</Label>
                  <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={100} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="cedula">Cédula / RUC</Label>
                    <Input id="cedula" value={cedula} onChange={(e) => setCedula(e.target.value)} placeholder="1712345678" required maxLength={20} />
                  </div>
                  <div>
                    <Label htmlFor="birthDate">Fecha de nacimiento</Label>
                    <Input id="birthDate" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="phone">WhatsApp (con código de país)</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="593999999999" required maxLength={20} />
                </div>
                <div>
                  <Label htmlFor="address">Dirección</Label>
                  <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Av. principal y calle..." required maxLength={200} />
                </div>
                <div>
                  <Label htmlFor="city">Ciudad</Label>
                  <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Manta, Bahía..." required maxLength={80} />
                </div>
                <div>
                  <Label htmlFor="message">Cuéntanos sobre tus propiedades</Label>
                  <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} placeholder="¿Cuántas propiedades tienes? ¿En qué playas?" />
                </div>
                <Button type="submit" disabled={saving} className="w-full bg-gradient-ocean text-primary-foreground">
                  {saving ? "Enviando..." : "Enviar solicitud"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
