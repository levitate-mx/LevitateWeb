import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Minus, Plus, UserRound, X } from "lucide-react";

type MenuLink = { label: string; href: string } | { label: string; disabled: true };
type MenuSection = { title: string; href: string } | { title: string; links: MenuLink[] };

const quickLinks = [
  { label: "Convocatoria", href: "/sedes/orizaba" },
  { label: "Inscripciones", href: "/inscripciones" },
];

const sections: MenuSection[] = [
  {
    title: "Sedes",
    links: [
      { label: "Orizaba", href: "/sedes/orizaba" },
      { label: "CDMX", href: "/sedes/cdmx" },
      { label: "Estado de México · edición concluida", href: "/sedes/estado-de-mexico" },
    ],
  },
  {
    title: "Modalidades",
    links: [
      { label: "Motion", href: "/modalidades/levitate-motion/generos" },
      { label: "Aerial", href: "/modalidades/levitate-aerial/evaluacion" },
      { label: "Relevé", href: "/releve" },
    ],
  },
  { title: "Workshops", href: "/workshops" },
  { title: "Premiación", href: "/premiacion" },
  { title: "Salón de la fama", href: "/salon-de-la-fama/mvps" },
  {
    title: "Tienda Oficial",
    links: [
      { label: "Taquilla · cerrada", disabled: true },
      { label: "Fotografía y video", href: "/tienda/foto-video" },
    ],
  },
];

const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com/levitate.mx/" },
  { label: "Facebook", href: "https://www.facebook.com/mx.levitate/" },
  { label: "WhatsApp", href: "https://whatsapp.com/channel/0029Vb92P9iBvvsmXv0crE0L" },
];

function activeSectionFromPath(pathname: string) {
  if (/^\/(?:sedes|hospedaje)(?:\/|$)/.test(pathname)) return "Sedes";
  if (/^\/(?:modalidades|releve|premio-releve)(?:\/|$)/.test(pathname)) return "Modalidades";
  if (/^\/(?:tienda|taquilla|foto-video|fotografia-video|fotografia-y-video)(?:\/|$)/.test(pathname)) return "Tienda Oficial";
  if (/^\/(?:inscripciones|registro|login)(?:\/|$)/.test(pathname)) return "Inscripciones";
  return null;
}

export function Logo({ useRootLinks = false, onClick }: { useRootLinks?: boolean; onClick?: () => void }) {
  return (
    <a className="ed-masthead__logo" href={useRootLinks ? "/#inicio" : "#inicio"} onClick={onClick} aria-label="Levitate MX inicio">
      <img src="/assets/levitate-logo-mx.png" alt="" />
    </a>
  );
}

function AcademyLink({ onClick }: { onClick?: () => void }) {
  return (
    <a className="ed-masthead__account" aria-label="Ingresar al panel de academias" href="/registro/academias" onClick={onClick}>
      <UserRound aria-hidden="true" size={20} strokeWidth={1.6} />
    </a>
  );
}

type LevitateHeaderProps = {
  activeLabel?: string;
  tone?: "default" | "light";
  useRootLinks?: boolean;
  variant?: "classic" | "pill";
};

export function LevitateHeader({ activeLabel, tone = "default", useRootLinks = false }: LevitateHeaderProps) {
  const [mounted, setMounted] = useState(false);
  const [pathname, setPathname] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [hasScrolled, setHasScrolled] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const active = activeSectionFromPath(pathname) ?? activeLabel;

  useEffect(() => {
    setMounted(true);
    setPathname(window.location.pathname.replace(/\/$/, ""));
    const syncScroll = () => setHasScrolled(window.scrollY > 48);
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncScroll);
  }, []);

  useEffect(() => {
    if (isOpen && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [isOpen]);

  const closeMenu = () => dialogRef.current?.close();

  const header = (
    <div className="levitate-home-nav-portal ed-masthead" data-tone={tone} data-scrolled={hasScrolled}>
      <header className="ed-masthead__bar">
        <nav className="ed-masthead__primary" aria-label="Navegación principal">
          <button type="button" className="ed-masthead__trigger" ref={triggerRef} aria-haspopup="dialog"
            aria-controls="levitate-pill-menu" aria-expanded={isOpen} onClick={() => setIsOpen(true)}>
            <span className="ed-masthead__lines" aria-hidden="true" />
            Menú
          </button>
          {quickLinks.map(link => (
            <a key={link.href} className="ed-masthead__quick" href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </a>
          ))}
        </nav>
        <Logo useRootLinks={useRootLinks} />
        <AcademyLink />
      </header>

      <dialog
        aria-label="Menú de Levitate"
        className="ed-directory"
        ref={dialogRef}
        onClose={() => {
          setIsOpen(false);
          setExpanded(null);
          triggerRef.current?.focus({ preventScroll: true });
        }}
      >
        <div id="levitate-pill-menu" hidden={!isOpen} inert={!isOpen}>
          <div className="ed-masthead__bar ed-directory__bar">
            <button aria-label="Cerrar menú" className="ed-masthead__trigger" type="button" onClick={closeMenu}>
              <X aria-hidden="true" size={19} strokeWidth={1.4} /> Cerrar
            </button>
            <Logo useRootLinks={useRootLinks} onClick={closeMenu} />
            <AcademyLink onClick={closeMenu} />
          </div>

          <div className="ed-directory__layout">
            <nav className="ed-directory__sections" aria-label="Secciones">
              {sections.map((section, index) => {
                const submenuId = `ed-directory-group-${index}`;
                const isExpanded = expanded === section.title;
                return (
                  <div className="ed-directory__row" key={section.title} data-current={active === section.title}>
                    {"links" in section ? (
                      <>
                        <button className="ed-directory__heading" type="button" aria-controls={submenuId} aria-expanded={isExpanded}
                          onClick={() => setExpanded(isExpanded ? null : section.title)}>
                          {section.title}
                          {isExpanded ? <Minus aria-hidden="true" /> : <Plus aria-hidden="true" />}
                        </button>
                        <aside className="ed-directory__subnav levitate-pill-menu__submenu--inline" id={submenuId}
                          aria-label={section.title} hidden={!isExpanded} inert={!isExpanded}>
                          {section.links.map(link => "disabled" in link ? (
                            <span aria-disabled="true" key={link.label}>{link.label}</span>
                          ) : (
                            <a key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}
                              onClick={closeMenu}>{link.label}</a>
                          ))}
                        </aside>
                      </>
                    ) : (
                      <a className="ed-directory__heading" href={section.href} aria-current={active === section.title ? "page" : undefined}
                        onClick={closeMenu}>{section.title}<ArrowRight aria-hidden="true" /></a>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="ed-directory__details">
              <div className="ed-directory__photo" aria-hidden="true" />
              <nav className="ed-directory__utility" aria-label="Accesos directos">
                {[...quickLinks, { label: "Documentos", href: "/documentos" }].map(link => (
                  <a key={link.href} href={link.href} onClick={closeMenu} aria-current={pathname === link.href ? "page" : undefined}>
                    {link.label}<ArrowRight aria-hidden="true" size={15} />
                  </a>
                ))}
              </nav>
              <aside className="ed-directory__contact" aria-label="Contacto">
                <img
                  className="ed-directory__colibri"
                  src="/assets/levitate-colibri.png"
                  alt="Levitate MX"
                  width="48"
                  height="48"
                />
                <a href="mailto:info.levitatemx@gmail.com">info.levitatemx@gmail.com</a>
                <div>
                  {socialLinks.map(link => <a key={link.href} href={link.href} aria-label={`${link.label} Levitate MX`}>{link.label}</a>)}
                </div>
              </aside>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );

  // Keep hydration identical to the prerender, then escape any clipped page heroes.
  return mounted ? createPortal(header, document.body) : header;
}
