import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
import { ImagePlus, X, Loader2, ArrowLeft } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type BeachZone = Database["public"]["Enums"]["beach_zone"];

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function EditProperty() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: rolesLoading } = useRoles();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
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
    is_active: true,
  });

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth");
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!id) return;
    supabase.from("properties").select("*").eq("id", id).single().then(({ data, error }) => {
      if (error || !data) {
        toast({ title: "Propiedad no encontrada", variant: "destructive" });
        navigate("/admin");
        return;
      }
      setOwnerId(data.owner_id);
      setExistingImages(data.images ?? []);
      setForm({
        title: data.title,
        description: data.description ?? "",
        address: data.address ?? "",
        beach_zone: data.beach_zone as BeachZone,
        price_per_night: String(data.price_per_night),
        max_guests: String(data.max_guests),
        bedrooms: String(data.bedrooms),
        bathrooms: String(data.bathrooms),
        amenities: data.amenities ?? [],
        is_active: data.is_active,
      });
      setLoading(false);
    });
  }, [id, navigate, toast]);

  useEffect(() => {
    if (!authLoading && !rolesLoading && !loading && user && ownerId) {
      if (!isAdmin && user.id !== ownerId) {
        toast({ title: "No autorizado", variant: "destructive" });
        navigate("/");
      }
    }
  }, [authLoading, rolesLoading, loading, user, ownerId, isAdmin, navigate, toast]);

  const toggleAmenity = (a: string) =>
    setForm((f) => ({ ...f, amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a] }));

  const removeExistingImage = (url: string) => setExistingImages((prev) => prev.filter((u) => u !== url));

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const valid = files.filter((f) => {
      if (!ACCEPTED_TYPES.includes(f.type)) {
        toast({ title: "Formato no soportado", variant: "destructive" });
        return false;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast({ title: "Archivo muy grande", description: "Máximo 5 MB", variant: "destructive" });
        return false;
      }
      return true;
    });
    const available = MAX_IMAGES - existingImages.length - newFiles.length;
    const toAdd = valid.slice(0, Math.max(0, available));
    setNewFiles((p) => [...p, ...toAdd]);
    setNewPreviews((p) => [...p, ...toAdd.map((f) => URL.createObjectURL(f))]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeNewImage = (idx: number) => {
    URL.revokeObjectURL(newPreviews[idx]);
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setNewPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const uploadNew = async (): Promise<string[]> => {
    const urls: string[] = [];
    for (const file of newFiles) {
      const ext = file.name.split(".").pop();
      const path = `${ownerId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("property-images").upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from("property-images").getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    return urls;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !form.beach_zone) return;
    setSaving(true);
    try {
      const uploaded = await uploadNew();
      const images = [...existingImages, ...uploaded];
      const { error } = await supabase.from("properties").update({
        title: form.title,
        description: form.description,
        address: form.address,
        beach_zone: form.beach_zone as BeachZone,
        price_per_night: parseFloat(form.price_per_night),
        max_guests: parseInt(form.max_guests),
        bedrooms: parseInt(form.bedrooms),
        bathrooms: parseInt(form.bathrooms),
        amenities: form.amenities,
        images,
        is_active: form.is_active,
      }).eq("id", id);
      if (error) throw error;
      toast({ title: "Propiedad actualizada" });
      navigate("/admin");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  const totalImages = existingImages.length + newFiles.length;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto max-w-2xl px-4 py-10">
        <Button variant="ghost" size="sm" onClick={() => navigate("/admin")} className="mb-4 gap-1">
          <ArrowLeft className="h-4 w-4" /> Volver al panel
        </Button>
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Editar propiedad</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <Label>Título</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div>
                <Label>Descripción</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Zona de playa</Label>
                  <Select value={form.beach_zone} onValueChange={(v) => setForm({ ...form, beach_zone: v as BeachZone })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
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
                <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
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
                <Label className="mb-2 block">Fotos ({totalImages}/{MAX_IMAGES})</Label>
                <div className="grid grid-cols-3 gap-3">
                  {existingImages.map((url) => (
                    <div key={url} className="relative aspect-[3/2] rounded-lg overflow-hidden border border-border">
                      <img src={url} alt="" className="h-full w-full object-cover" />
                      <button type="button" onClick={() => removeExistingImage(url)} className="absolute top-1 right-1 rounded-full bg-background/80 p-1 hover:bg-destructive hover:text-destructive-foreground transition-colors">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {newPreviews.map((src, i) => (
                    <div key={`new-${i}`} className="relative aspect-[3/2] rounded-lg overflow-hidden border border-primary">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <span className="absolute bottom-1 left-1 rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">Nueva</span>
                      <button type="button" onClick={() => removeNewImage(i)} className="absolute top-1 right-1 rounded-full bg-background/80 p-1 hover:bg-destructive hover:text-destructive-foreground transition-colors">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {totalImages < MAX_IMAGES && (
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="flex aspect-[3/2] flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/30 text-muted-foreground hover:border-primary hover:text-primary transition-colors">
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
                    <label key={a} className="flex items-center gap-2 text-sm cursor-pointer">
                      <Checkbox checked={form.amenities.includes(a)} onCheckedChange={() => toggleAmenity(a)} />
                      {a}
                    </label>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: !!v })} />
                Propiedad activa (visible para los clientes)
              </label>

              <Button type="submit" disabled={saving} className="w-full bg-gradient-ocean text-primary-foreground">
                {saving ? "Guardando..." : "Guardar cambios"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
