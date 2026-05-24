import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";

const ADMIN_USERNAME = "adminplayas";
const ADMIN_EMAIL = "adminplayas@admin.local";

function resolveEmail(input: string) {
  const trimmed = input.trim();
  if (trimmed.toLowerCase() === ADMIN_USERNAME) return ADMIN_EMAIL;
  return trimmed;
}

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  // Datos cliente
  const [cedula, setCedula] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");

  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const redirectTo = (location.state as any)?.redirectTo || "/";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const resolved = resolveEmail(email);
      if (isSignUp) {
        if (!/^\d{7,15}$/.test(phone.replace(/\D/g, ""))) {
          throw new Error("WhatsApp inválido (formato 593999999999)");
        }
        if (!/^[0-9A-Za-z\-]{5,20}$/.test(cedula.trim())) {
          throw new Error("Cédula inválida");
        }
        await signUp(resolved, password, fullName);
        await signIn(resolved, password);

        // Guardar datos extra del cliente en el perfil
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("profiles").update({
            full_name: fullName.trim(),
            phone_whatsapp: phone.trim(),
            cedula: cedula.trim(),
            address: address.trim(),
            city: city.trim(),
            birth_date: birthDate || null,
            emergency_contact: emergencyContact.trim(),
          }).eq("user_id", user.id);
        }

        toast({ title: "¡Bienvenido!", description: "Tu cuenta ha sido creada." });
        navigate(redirectTo);
      } else {
        await signIn(resolved, password);
        navigate(redirectTo);
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md border-border">
          <CardHeader className="text-center">
            <span className="text-4xl" aria-hidden="true">🏖️</span>
            <CardTitle className="font-display text-2xl">
              {isSignUp ? "Crear Cuenta" : "Iniciar Sesión"}
            </CardTitle>
            {isSignUp && (
              <p className="text-sm text-muted-foreground">
                {redirectTo === "/trabaja-con-nosotros"
                  ? "Completa tus datos para registrarte como arrendatario"
                  : "Completa tus datos para registrarte como cliente"}
              </p>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignUp && (
                <>
                  <div>
                    <Label htmlFor="fullName">Nombre completo</Label>
                    <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={100} />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="cedula">Cédula / Documento</Label>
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
                    <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Av. principal y calle..." maxLength={200} />
                  </div>
                  <div>
                    <Label htmlFor="city">Ciudad</Label>
                    <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Quito, Manta..." maxLength={80} />
                  </div>
                  <div>
                    <Label htmlFor="emergency">Contacto de emergencia (nombre y teléfono)</Label>
                    <Input id="emergency" value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} placeholder="Ana Pérez · 593999111222" maxLength={150} />
                  </div>
                </>
              )}
              <div>
                <Label htmlFor="email">{isSignUp ? "Correo electrónico" : "Correo o usuario"}</Label>
                <Input id="email"
                  type={isSignUp ? "email" : "text"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">Contraseña</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={isSignUp ? 6 : 1} />
              </div>
              <Button type="submit" className="w-full bg-gradient-ocean text-primary-foreground" disabled={loading}>
                {loading ? "Cargando..." : isSignUp ? "Registrarse" : "Ingresar"}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              {isSignUp ? "¿Ya tienes cuenta?" : "¿No tienes cuenta?"}{" "}
              <button onClick={() => setIsSignUp(!isSignUp)} className="font-medium text-primary hover:underline">
                {isSignUp ? "Ingresar" : "Regístrate"}
              </button>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
