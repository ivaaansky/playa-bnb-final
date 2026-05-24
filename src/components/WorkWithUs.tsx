import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Home, DollarSign, Users, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export default function WorkWithUs() {
  const { user } = useAuth();

  return (
    <section className="bg-gradient-ocean py-20">
      <div className="container mx-auto px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="font-display text-3xl font-bold text-primary-foreground md:text-4xl">
            ¿Tienes un departamento en la playa?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-primary-foreground/80">
            Únete a PlayasManabí y empieza a generar ingresos con tu propiedad.
            Miles de turistas buscan alojamiento en las playas de Manabí.
          </p>

          <div className="mx-auto mt-10 grid max-w-3xl gap-6 sm:grid-cols-3">
            {[
              { icon: Home, title: "Publica Gratis", desc: "Registra tu propiedad sin costo" },
              { icon: Users, title: "Contacto Directo", desc: "Los inquilinos te escriben por WhatsApp" },
              { icon: DollarSign, title: "Sin Comisiones", desc: "Tú manejas el pago directamente" },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="rounded-xl bg-primary-foreground/10 p-6 backdrop-blur-sm"
              >
                <item.icon className="mx-auto h-10 w-10 text-primary-foreground" />
                <h3 className="mt-3 font-display text-lg font-semibold text-primary-foreground">{item.title}</h3>
                <p className="mt-1 text-sm text-primary-foreground/70">{item.desc}</p>
              </motion.div>
            ))}
          </div>

          <Link to={user ? "/trabaja-con-nosotros" : "/auth"} state={{ redirectTo: "/trabaja-con-nosotros" }}>
            <Button
              size="lg"
              className="mt-10 bg-sunset text-accent-foreground hover:bg-sunset/90 text-lg px-8 py-6"
            >
              <TrendingUp className="mr-2 h-5 w-5" />
              Trabaja con Nosotros
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
