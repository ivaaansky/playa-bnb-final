import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { BEACH_ZONES, AMENITIES_OPTIONS } from "@/lib/constants";
import Navbar from "@/components/Navbar";
import { ImagePlus, X } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type BeachZone = Database["public"]["Enums"]["beach_zone"];

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function CreateProperty() {
  const { user, loading: authLoading } = useAuth();
  const { isArrendatario, isAdmin, loading: rolesLoading } = useRoles();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    address: "",
    beach_zone: "" as BeachZone | "",
    price_per_night: "",
    max_guests: "2",
    bedrooms: "1",
    bathrooms: "1",
    amenities: [] as string[],
  });

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth");
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!authLoading && !rolesLoading && user && !isArrendatario && !isAdmin) {
      navigate("/trabaja-con-nosotros");
    }
  }, [user, authLoading, rolesLoading, isArrendatario, isAdmin, navigate]);

  const toggleAmenity = (a: string) => {
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a],
    }));
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const valid = files.filter((f) => {
      if (!ACCEPTED_TYPES.includes(f.type)) {
        toast({ title: "Formato no soportado", description: "Solo JPG, PNG o WebP", variant: "destructive" });
        return false;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast({ title: "Archivo muy grande", description: "Máximo 5 MB por imagen", variant: "destructive" });
        return false;
      }
      return true;
    });
    const available = MAX_IMAGES - imageFiles.length;
    const toAdd = valid.slice(0, available);
    setImageFiles((prev) => [...prev, ...toAdd]);
    setImagePreviews((prev) => [...prev, ...toAdd.map((f) => URL.createObjectURL(f))]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeImage = (idx: number) => {
    URL.revokeObjectURL(imagePreviews[idx]);
    setImageFiles((prev) => prev.filter((_, i) => i !== idx));
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const uploadImages = async (): Promise<string[]> => {
    const urls: string[] = [];
    for (const file of imageFiles) {
      const ext = file.name.split(".").pop();
      const path = `${user!.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("property-images").upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from("property-images").getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    return urls;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.beach_zone) return;
    setSaving(true);

    try {
      const imageUrls = await uploadImages();

      const { error } = await supabase.from("properties").insert({
        owner_id: user.id,
        title: form.title,
        description: form.description,
        address: form.address,
        beach_zone: form.beach_zone as BeachZone,
        price_per_night: parseFloat(form.price_per_night),
        max_guests: parseInt(form.max_guests),
        bedrooms: parseInt(form.bedrooms),
        bathrooms: parseInt(form.bathrooms),
        amenities: form.amenities,
        images: imageUrls,
      });

      if (error) throw error;
      toast({ title: "¡Propiedad publicada!" });
      navigate("/");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto max-w-2xl px-4 py-12">
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Publicar Propiedad</CardTitle>
            <p className="text-sm text-muted-foreground">Completa los datos de tu departamento para que los inquilinos puedan contactarte.</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <Label>Título</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ej: Departamento frente al mar en Canoa" required />
              </div>
              <div>
                <Label>Descripción</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} placeholder="Describe tu propiedad..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Zona de playa</Label>
                  <Select value={form.beach_zone} onValueChange={(v) => setForm({ ...form, beach_zone: v as BeachZone })}>
                    <SelectTrigger><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(BEACH_ZONES).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Precio por noche ($)</Label>
                  <Input type="number" min="1" value={form.price_per_night} onChange={(e) => setForm({ ...form, price_per_night: e.target.value })} required />
                </div>
              </div>
              <div>
                <Label>Dirección</Label>
                <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Dirección o referencia" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Huéspedes</Label>
                  <Input type="number" min="1" value={form.max_guests} onChange={(e) => setForm({ ...form, max_guests: e.target.value })} />
                </div>
                <div>
                  <Label>Dormitorios</Label>
                  <Input type="number" min="1" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} />
                </div>
                <div>
                  <Label>Baños</Label>
                  <Input type="number" min="1" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} />
                </div>
              </div>
              <div>
                <Label className="mb-2 block">Fotos del departamento (máx. {MAX_IMAGES}, 1200×800 px recomendado)</Label>
                <div className="grid grid-cols-3 gap-3">
                  {imagePreviews.map((src, i) => (
                    <div key={i} className="relative aspect-[3/2] rounded-lg overflow-hidden border border-border">
                      <img src={src} alt={`Preview ${i + 1}`} className="h-full w-full object-cover" />
                      <button type="button" onClick={() => removeImage(i)} className="absolute top-1 right-1 rounded-full bg-background/80 p-1 hover:bg-destructive hover:text-destructive-foreground transition-colors">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {imageFiles.length < MAX_IMAGES && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex aspect-[3/2] flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/30 text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                    >
                      <ImagePlus className="h-8 w-8" />
                      <span className="mt-1 text-xs">Subir foto</span>
                    </button>
                  )}
                </div>
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={handleImageSelect} />
              </div>
              <div>
                <Label className="mb-2 block">Amenidades</Label>
                <div className="grid grid-cols-2 gap-2">
                  {AMENITIES_OPTIONS.map((a) => (
                    <label key={a} className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                      <Checkbox checked={form.amenities.includes(a)} onCheckedChange={() => toggleAmenity(a)} />
                      {a}
                    </label>
                  ))}
                </div>
              </div>
              <Button type="submit" disabled={saving} className="w-full bg-gradient-ocean text-primary-foreground">
                {saving ? "Publicando..." : "Publicar Propiedad"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
