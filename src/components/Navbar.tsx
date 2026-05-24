import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { Button } from "@/components/ui/button";
import { LogOut, User, Home, Plus, Shield, Briefcase } from "lucide-react";

export default function Navbar() {
  const { user, signOut } = useAuth();
  const { isAdmin, isArrendatario } = useRoles();
  const navigate = useNavigate();

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md" aria-label="Navegación principal">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2" aria-label="PlayasManabí — Inicio">
          <span className="text-2xl" aria-hidden="true">🏖️</span>
          <span className="font-display text-xl font-bold text-foreground">
            Playas<span className="text-primary">Manabí</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link to="/">
            <Button variant="ghost" size="sm" className="gap-2">
              <Home className="h-4 w-4" />
              <span className="hidden sm:inline">Inicio</span>
            </Button>
          </Link>

          {!isArrendatario && !isAdmin && (
            <Link to="/trabaja-con-nosotros">
              <Button size="sm" variant="outline" className="gap-2 border-sunset text-sunset hover:bg-sunset hover:text-accent-foreground">
                <Briefcase className="h-4 w-4" />
                <span className="hidden sm:inline">Trabaja con nosotros</span>
              </Button>
            </Link>
          )}

          {user ? (
            <>
              {isAdmin && (
                <Link to="/admin">
                  <Button size="sm" variant="outline" className="gap-2">
                    <Shield className="h-4 w-4" />
                    <span className="hidden sm:inline">Admin</span>
                  </Button>
                </Link>
              )}
              {(isArrendatario || isAdmin) && (
                <Link to="/publicar">
                  <Button size="sm" className="gap-2 bg-gradient-ocean text-primary-foreground hover:opacity-90">
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">Publicar</span>
                  </Button>
                </Link>
              )}
              <Link to="/perfil">
                <Button variant="ghost" size="sm" className="gap-2">
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">Perfil</span>
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={() => signOut().then(() => navigate("/"))} aria-label="Cerrar sesión">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Link to="/auth">
              <Button size="sm" className="bg-gradient-ocean text-primary-foreground hover:opacity-90">
                Ingresar
              </Button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
