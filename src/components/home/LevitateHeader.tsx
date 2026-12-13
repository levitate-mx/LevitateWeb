import { useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Download, FileText, Grip, UserRound, X } from "lucide-react";
import { convocatoria2027PdfHref } from "../../data/convocatoriaPrimavera2027";

type NavItem = {
  label: string;
  href?: string;
  children?: NavItem[];
  download?: boolean;
  disabled?: boolean;
};

type PillMenuLink = {
  label: string;
  href?: string;
  disabled?: boolean;
};

type PillMenuSection = {
  title: string;
  href?: string;
  links?: PillMenuLink[];
};

const motionRegulationsPdfHref = "/assets/reglamento-levitate-motion.pdf";
const aerialRegulationsPdfHref = "/assets/reglamento-levitate-aerial.pdf";
const documentsHubHref = "/documentos";

const navItems: NavItem[] = [
  { label: "Inicio", href: "#inicio" },
  { label: "Convocatoria", href: convocatoria2027PdfHref },
  {
    label: "Modalidades",
    href: "/modalidades/levitate-motion/generos",
    children: [
      {
        label: "Motion",
        href: "/modalidades/levitate-motion/generos",
        children: [
          { label: "Géneros", href: "/modalidades/levitate-motion/generos" },
          { label: "Evaluación", href: "/evaluaciones" },
          { label: "Reglamento", href: motionRegulationsPdfHref, download: true },
        ],
      },
      {
        label: "Aerial",
        href: "/modalidades/levitate-aerial/evaluacion",
        children: [
          { label: "Niveles", href: "/modalidades/levitate-aerial/evaluacion" },
          { label: "Evaluación", href: "/modalidades/levitate-aerial/evaluacion" },
          { label: "Reglamento", href: aerialRegulationsPdfHref, download: true },
        ],
      },
      {
        label: "Relevé",
        href: "/releve",
      },
    ],
  },
  {
    label: "Inscripciones",
    href: "/inscripciones",
  },
  {
    label: "Salón de la fama",
    href: "/salon-de-la-fama/mvps",
  },
  { label: "Contacto", href: "#contacto" },
];

function resolveHref(href: string, useRootLinks: boolean) {
  if (!useRootLinks || href.startsWith("/")) {
    return href;
  }

  return `/${href}`;
}

function mainLinkProps(href: string, useRootLinks: boolean) {
  return href.endsWith(".pdf")
    ? { href, target: "_blank", rel: "noreferrer" }
    : { href: resolveHref(href, useRootLinks) };
}

function getActiveLabelFromPath(pathname: string) {
  if (/^\/(?:sedes|hospedaje)(?:\/|$)/.test(pathname)) return "Convocatoria";
  if (/^\/(?:modalidades|evaluaciones|releve)(?:\/|$)/.test(pathname)) return "Modalidades";
  if (/^\/(?:inscripciones|registro|login)(?:\/|$)/.test(pathname)) return "Inscripciones";
  if (/^\/workshops(?:\/|$)/.test(pathname)) return "Workshops";
  if (/^\/premiacion(?:\/|$)/.test(pathname)) return "Premiación";
  if (/^\/salon-de-la-fama(?:\/|$)/.test(pathname)) return "Salón de la fama";
  if (/^\/(?:tienda|taquilla|foto-video|fotografia-video|fotografia-y-video)(?:\/|$)/.test(pathname)) {
    return "Tienda Oficial";
  }
  if (/^\/documentos(?:\/|$)/.test(pathname)) return "Documentos";
  if (pathname === "/" || pathname === "") return "Inicio";
  return null;
}

export function Logo({ useRootLinks = false }: { useRootLinks?: boolean }) {
  return (
    <a className="levitate-logo" href={useRootLinks ? "/#inicio" : "#inicio"} aria-label="Levitate MX inicio">
      <img src="/assets/levitate-logo-mx.png" alt="" aria-hidden="true" />
    </a>
  );
}

type LevitateHeaderProps = {
  activeLabel?: string;
  tone?: "default" | "light";
  useRootLinks?: boolean;
  variant?: "classic" | "pill";
};

const capsuleNavItems: PillMenuSection[] = [
  {
    title: "Menú",
  },
  {
    title: "Inicio",
    href: "#inicio",
  },
  {
    title: "Convocatoria",
    href: convocatoria2027PdfHref,
  },
  {
    title: "Inscripciones",
    href: "/inscripciones",
  },
];

const pillMenuSections: PillMenuSection[] = [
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
  {
    title: "Workshops",
    href: "/workshops",
  },
  {
    title: "Premiación",
    href: "/premiacion",
  },
  {
    title: "Salón de la fama",
    href: "/salon-de-la-fama/mvps",
  },
  {
    title: "Tienda Oficial",
    links: [
      { label: "Taquilla", href: "/taquilla" },
      { label: "Fotografía y video", href: "/tienda/foto-video" },
    ],
  },
];

export function LevitateHeader({
  activeLabel,
  tone = "default",
  useRootLinks = false,
  variant = "pill",
}: LevitateHeaderProps) {
  // Normalize legacy callers to the shared public navigation while their APIs migrate.
  const resolvedVariant = variant === "classic" ? "pill" : variant;
  const [pathActiveLabel, setPathActiveLabel] = useState<string | null>(null);
  const resolvedActiveLabel = pathActiveLabel ?? activeLabel ?? "Inicio";
  const currentPillSection = resolvedActiveLabel === "Convocatoria" ? "Sedes" : resolvedActiveLabel;
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [renderedMenu, setRenderedMenu] = useState<string | null>(null);
  const [isMenuClosing, setIsMenuClosing] = useState(false);
  const [isPillMenuOpen, setIsPillMenuOpen] = useState(false);
  const [activePillSection, setActivePillSection] = useState<string | null>(null);
  const [isScrollCompact, setIsScrollCompact] = useState(false);
  const [isPastHero, setIsPastHero] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const capsuleMenuRef = useRef<HTMLDivElement>(null);
  const pillMenuRef = useRef<HTMLDivElement>(null);
  const pillSubmenuRef = useRef<HTMLElement>(null);
  const pillMenuSectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const scrollFrameRef = useRef<number | null>(null);
  const renderedNavItem = navItems.find((item) => item.label === renderedMenu && item.children);
  const selectedPillSection = pillMenuSections.find((section) => section.title === activePillSection && section.links);
  const [pillSubmenuLayout, setPillSubmenuLayout] = useState<{ left: number; reach: number; top: number } | null>(null);
  useEffect(() => {
    setPathActiveLabel(getActiveLabelFromPath(window.location.pathname));
  }, []);
  useEffect(() => { setPortalReady(true); }, []);
  const pillMenuStyle = selectedPillSection && pillSubmenuLayout
    ? ({
        "--levitate-pill-submenu-left": `${pillSubmenuLayout.left}px`,
        "--levitate-pill-submenu-reach": `${pillSubmenuLayout.reach}px`,
        "--levitate-pill-submenu-top": `${pillSubmenuLayout.top}px`,
      } as CSSProperties)
    : undefined;
  const dropdown = renderedNavItem ? (
    <div
      aria-hidden={isMenuClosing}
      aria-label={`${renderedNavItem.label} submenu`}
      className={`levitate-nav__dropdown ${isMenuClosing ? "is-closing" : "is-open"}`}
      onFocus={() => setActiveMenu(renderedNavItem.label)}
      onMouseEnter={() => setActiveMenu(renderedNavItem.label)}
      onMouseLeave={() => setActiveMenu(null)}
      onPointerEnter={() => setActiveMenu(renderedNavItem.label)}
      onPointerLeave={() => setActiveMenu(null)}
    >
      <div className="levitate-nav__dropdown-visual" aria-hidden="true" />
      <div className="levitate-nav__dropdown-list">
        {renderedNavItem.children?.map((child) => (
          <div className="levitate-nav__dropdown-item" key={child.label}>
            {child.disabled ? (
              <span aria-disabled="true" className="levitate-nav__dropdown-main is-disabled">
                {child.label}
              </span>
            ) : (
              <a className="levitate-nav__dropdown-main" href={resolveHref(child.href ?? "#inicio", useRootLinks)}>
                {child.label}
              </a>
            )}
            {child.children ? (
              <div className="levitate-nav__dropdown-sublist" aria-label={`${child.label} submenu`}>
                {child.children.map((nestedChild) => (
                  <a
                    className={nestedChild.download ? "is-download" : undefined}
                    download={nestedChild.download ? true : undefined}
                    href={resolveHref(nestedChild.href ?? "#inicio", useRootLinks)}
                    key={nestedChild.label}
                  >
                    <span>{nestedChild.label}</span>
                    {nestedChild.download ? <Download aria-hidden="true" size={14} strokeWidth={2.2} /> : null}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  ) : null;

  useEffect(() => {
    if (activeMenu) {
      setRenderedMenu(activeMenu);
      setIsMenuClosing(false);
      return;
    }

    if (!renderedMenu) {
      return;
    }

    setIsMenuClosing(true);
    const closeTimer = window.setTimeout(() => {
      setRenderedMenu(null);
      setIsMenuClosing(false);
    }, 280);

    return () => window.clearTimeout(closeTimer);
  }, [activeMenu, renderedMenu]);

  useEffect(() => {
    if (!activeMenu) {
      return;
    }

    const closeMenu = () => setActiveMenu(null);
    const listenerOptions = { passive: true, capture: true };

    window.addEventListener("wheel", closeMenu, listenerOptions);
    window.addEventListener("touchmove", closeMenu, listenerOptions);
    window.addEventListener("scroll", closeMenu, { passive: true });

    return () => {
      window.removeEventListener("wheel", closeMenu, listenerOptions);
      window.removeEventListener("touchmove", closeMenu, listenerOptions);
      window.removeEventListener("scroll", closeMenu);
    };
  }, [activeMenu]);

  useEffect(() => {
    if (!isPillMenuOpen) {
      return;
    }

    const closePillMenu = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPillMenuOpen(false);
        setActivePillSection(null);
      }
    };

    const closeOnOutsideClick = (event: globalThis.PointerEvent) => {
      if (
        event.target instanceof Node &&
        !capsuleMenuRef.current?.contains(event.target) &&
        !pillMenuRef.current?.contains(event.target) &&
        !pillSubmenuRef.current?.contains(event.target)
      ) {
        setIsPillMenuOpen(false);
        setActivePillSection(null);
      }
    };

    window.addEventListener("keydown", closePillMenu);
    window.addEventListener("pointerdown", closeOnOutsideClick);

    return () => {
      window.removeEventListener("keydown", closePillMenu);
      window.removeEventListener("pointerdown", closeOnOutsideClick);
    };
  }, [isPillMenuOpen]);

  useEffect(() => {
    if (!isPillMenuOpen || !selectedPillSection) {
      setPillSubmenuLayout(null);
      return;
    }

    const updatePillSubmenuLayout = () => {
      const menu = pillMenuRef.current;
      const activeSection = pillMenuSectionRefs.current[selectedPillSection.title];
      const activeHeading = activeSection?.querySelector<HTMLElement>(".levitate-pill-menu__heading");

      if (!menu || !activeHeading) {
        return;
      }

      const menuRect = menu.getBoundingClientRect();
      const headingRect = activeHeading.getBoundingClientRect();

      setPillSubmenuLayout({
        left: Math.round(menuRect.right - 28),
        reach: Math.round(Math.max(headingRect.bottom - menuRect.top, 148)),
        top: Math.round(menuRect.top + 2),
      });
    };

    updatePillSubmenuLayout();
    window.addEventListener("resize", updatePillSubmenuLayout);
    window.addEventListener("scroll", updatePillSubmenuLayout, { passive: true });

    return () => {
      window.removeEventListener("resize", updatePillSubmenuLayout);
      window.removeEventListener("scroll", updatePillSubmenuLayout);
    };
  }, [isPillMenuOpen, selectedPillSection]);

  useEffect(() => {
    if (resolvedVariant !== "pill") {
      return;
    }

    let lastScrollY = window.scrollY;
    let isTicking = false;

    const updateNavState = () => {
      const currentScrollY = Math.max(window.scrollY, 0);
      const delta = currentScrollY - lastScrollY;
      const pastHero = currentScrollY > window.innerHeight * 0.72;

      setIsPastHero(pastHero);

      if (currentScrollY <= 12) {
        setIsScrollCompact(false);
        setIsPastHero(false);
        lastScrollY = currentScrollY;
        isTicking = false;
        return;
      }

      if (Math.abs(delta) >= 7) {
        if (delta > 0) {
          setIsScrollCompact(true);
          setIsPillMenuOpen(false);
          setActivePillSection(null);
        } else {
          setIsScrollCompact(false);
        }

        lastScrollY = currentScrollY;
      }

      isTicking = false;
    };

    const handleScroll = () => {
      if (isTicking) {
        return;
      }

      isTicking = true;
      scrollFrameRef.current = window.requestAnimationFrame(updateNavState);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);

      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
      }
    };
  }, [resolvedVariant]);

  const handleNavPointer = (event: MouseEvent<HTMLElement> | PointerEvent<HTMLElement>) => {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("[data-nav-label]");
    const item = navItems.find((navItem) => navItem.label === link?.dataset.navLabel);
    setActivePillSection(null);
    setActiveMenu(item?.children ? item.label : null);
  };

  const closeCapsuleSubmenu = () => {
    setIsPillMenuOpen(false);
    setActivePillSection(null);
  };

  const openPillMenu = (sectionTitle: string | null = null) => {
    setActiveMenu(null);
    setIsPillMenuOpen(true);
    setActivePillSection(sectionTitle);
  };

  const closePillMenu = () => {
    setIsPillMenuOpen(false);
    setActivePillSection(null);
  };

  const renderNavItem = (item: NavItem) => (
    <div className={`levitate-nav__item${activeMenu === item.label ? " is-open" : ""}`} key={item.label}>
      <a
        aria-expanded={item.children ? activeMenu === item.label : undefined}
        aria-haspopup={item.children ? "true" : undefined}
        aria-current={item.label === resolvedActiveLabel ? "page" : undefined}
        className={`levitate-nav__link${item.label === resolvedActiveLabel ? " is-active" : ""}`}
        data-nav-label={item.label}
        {...mainLinkProps(item.href ?? "#inicio", useRootLinks)}
        onBlur={(event) => {
          if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) {
            setActiveMenu(null);
          }
        }}
        onClick={(event) => {
          if (item.children) {
            event.preventDefault();
            setActiveMenu((current) => (current === item.label ? null : item.label));
          }
        }}
        onFocus={() => {
          if (item.children) {
            setActiveMenu(item.label);
          }
        }}
        onMouseEnter={() => {
          if (item.children) {
            setActiveMenu(item.label);
          } else {
            setActiveMenu(null);
          }
        }}
        onMouseOver={() => {
          if (item.children) {
            setActiveMenu(item.label);
          }
        }}
        onPointerEnter={() => {
          if (item.children) {
            setActiveMenu(item.label);
          } else {
            setActiveMenu(null);
          }
        }}
      >
        {item.label}
      </a>
    </div>
  );

  const renderCapsuleNavItem = (item: PillMenuSection) => {
    const isOpen = item.title === "Menú" ? isPillMenuOpen : activePillSection === item.title;
    const hasSubmenu = Boolean(item.links?.length);
    const submenuId = `levitate-capsule-submenu-${item.title.toLowerCase().replace(/\s+/g, "-")}`;
    const itemClassName = `levitate-nav__capsule-item${isOpen ? " is-open" : ""}`;
    const controlClassName =
      item.title === "Menú"
        ? `levitate-nav__menu-trigger${isOpen ? " is-active" : ""}`
        : `levitate-nav__link${item.title === resolvedActiveLabel ? " is-active" : ""}${isOpen ? " is-open" : ""}`;

    return (
      <div className={itemClassName} data-capsule-title={item.title} key={item.title}>
        {item.title === "Menú" ? (
          <button
            aria-controls="levitate-pill-menu"
            aria-expanded={isPillMenuOpen}
            className={controlClassName}
            onClick={() => {
              if (isPillMenuOpen) {
                closePillMenu();
              } else {
                openPillMenu();
              }
            }}
            type="button"
          >
            <Grip aria-hidden="true" size={17} strokeWidth={2.25} />
            <span>{item.title}</span>
          </button>
        ) : hasSubmenu ? (
          <button
            aria-controls={submenuId}
            aria-expanded={isOpen}
            className={controlClassName}
            onClick={() => {
              setActiveMenu(null);
              setActivePillSection((current) => (current === item.title ? null : item.title));
            }}
            type="button"
          >
            {item.title === "Menú" ? <Grip aria-hidden="true" size={17} strokeWidth={2.25} /> : null}
            <span>{item.title}</span>
          </button>
        ) : (
          <a
            aria-current={item.title === resolvedActiveLabel ? "page" : undefined}
            className={controlClassName}
            {...mainLinkProps(item.href ?? "#inicio", useRootLinks)}
            onClick={closeCapsuleSubmenu}
          >
            {item.title}
          </a>
        )}

        {isOpen && item.links ? (
          <div className="levitate-nav__submenu-flow" id={submenuId} aria-label={`${item.title} submenu`}>
            {item.links.map((link) => (
              link.disabled ? (
                <span aria-disabled="true" className="is-disabled" key={link.label}>
                  {link.label}
                </span>
              ) : (
                <a href={resolveHref(link.href ?? "#inicio", useRootLinks)} key={link.label} onClick={closeCapsuleSubmenu}>
                  {link.label}
                </a>
              )
            ))}
          </div>
        ) : null}
      </div>
    );
  };

  if (resolvedVariant === "pill") {
    const pillHeader = (
      <div className="levitate-menu-shell levitate-menu-shell--pill">
        <header
          className={`levitate-nav levitate-nav--pill${tone === "light" ? " levitate-nav--light" : ""}${
            isScrollCompact ? " is-scroll-compact" : ""
          }${
            isPastHero ? " is-past-hero" : ""
          }`}
        >
          <div className="levitate-nav__group levitate-nav__group--primary" ref={capsuleMenuRef}>
            <nav className="levitate-nav__capsule" aria-label="Navegación principal">
              {capsuleNavItems.map(renderCapsuleNavItem)}
            </nav>
          </div>

          <Logo useRootLinks={useRootLinks} />

          <div className="levitate-nav__login-wrap">
            <a
              aria-label="Ingresar al panel de academias"
              className="levitate-nav__login"
              href="/registro/academias"
              onClick={() => {
                setActiveMenu(null);
                setActivePillSection(null);
                setIsPillMenuOpen(false);
              }}
            >
              <UserRound aria-hidden="true" size={20} strokeWidth={2.25} />
            </a>
          </div>
        </header>

          <div
            className={`levitate-pill-menu${selectedPillSection ? " has-submenu" : ""}`}
            id="levitate-pill-menu"
            ref={pillMenuRef}
            hidden={!isPillMenuOpen}
            inert={!isPillMenuOpen}
          >
            <button
              aria-label="Cerrar menú"
              className="levitate-pill-menu__close"
              onClick={closePillMenu}
              type="button"
            >
              <X aria-hidden="true" size={24} strokeWidth={2.2} />
            </button>

            <div className="levitate-pill-menu__content">
              <div className="levitate-pill-menu__links">
                <a
                  className="levitate-pill-menu__heading levitate-pill-menu__compact-link"
                  {...mainLinkProps(convocatoria2027PdfHref, useRootLinks)}
                  onClick={closePillMenu}
                >
                  <strong>Convocatoria</strong>
                </a>
                {pillMenuSections.map((section) => (
                  <section
                    className={`${activePillSection === section.title ? "has-active-submenu" : ""}${
                      currentPillSection === section.title ? " is-current" : ""
                    }`.trim() || undefined}
                    key={section.title}
                    ref={(node) => {
                      pillMenuSectionRefs.current[section.title] = node;
                    }}
                  >
                    {section.links ? (
                      <button
                        aria-controls={`levitate-pill-submenu-${section.title.toLowerCase().replace(/\s+/g, "-")}`}
                        aria-expanded={activePillSection === section.title}
                        className={`levitate-pill-menu__heading${activePillSection === section.title ? " is-active" : ""}${
                          currentPillSection === section.title ? " is-current" : ""
                        }`}
                        onClick={() => setActivePillSection((current) => (current === section.title ? null : section.title))}
                        type="button"
                      >
                        <strong>{section.title}</strong>
                      </button>
                    ) : (
                      <a
                        aria-current={currentPillSection === section.title ? "page" : undefined}
                        className={`levitate-pill-menu__heading${
                          currentPillSection === section.title ? " is-current" : ""
                        }`}
                        href={resolveHref(section.href ?? "#inicio", useRootLinks)}
                        onClick={closePillMenu}
                      >
                        <strong>{section.title}</strong>
                      </a>
                    )}

                    {section.links ? (
                      <aside
                        className="levitate-pill-menu__submenu levitate-pill-menu__submenu--inline"
                        aria-label={`${section.title} submenu`}
                        hidden={activePillSection !== section.title}
                        inert={activePillSection !== section.title}
                      >
                        {section.links.map((link) => (
                          link.disabled ? (
                            <span aria-disabled="true" className="is-disabled" key={link.label}>
                              {link.label}
                            </span>
                          ) : (
                            <a href={resolveHref(link.href ?? "#inicio", useRootLinks)} key={link.label} onClick={closePillMenu}>
                              {link.label}
                            </a>
                          )
                        ))}
                      </aside>
                    ) : null}
                  </section>
                ))}
              </div>

              <a
                className="levitate-pill-menu__documents-cta"
                href={resolveHref(documentsHubHref, useRootLinks)}
                onClick={closePillMenu}
              >
                <span className="levitate-pill-menu__documents-icon" aria-hidden="true">
                  <FileText size={16} strokeWidth={2} />
                </span>
                <span className="levitate-pill-menu__documents-copy">
                  <strong>Documentos</strong>
                </span>
              </a>

              <aside className="levitate-pill-menu__contact" aria-label="Contacto">
                <strong>
                  Levitate MX<sup>®</sup>
                </strong>
                <a className="levitate-pill-menu__email" href="mailto:info.levitatemx@gmail.com">
                  info.levitatemx@gmail.com
                </a>
                <div className="levitate-pill-menu__contact-links">
                  <a
                    className="levitate-pill-menu__social-button"
                    href="https://whatsapp.com/channel/0029Vb92P9iBvvsmXv0crE0L"
                    aria-label="WhatsApp Levitate MX"
                  >
                    <img src="/assets/icons/whatsapp.png" alt="" aria-hidden="true" />
                  </a>
                  <a
                    className="levitate-pill-menu__social-button"
                    href="https://www.facebook.com/mx.levitate/"
                    aria-label="Facebook Levitate MX"
                  >
                    <img src="/assets/icons/facebook.png" alt="" aria-hidden="true" />
                  </a>
                  <a
                    className="levitate-pill-menu__social-button"
                    href="https://www.instagram.com/levitate.mx/"
                    aria-label="Instagram Levitate MX"
                  >
                    <img src="/assets/icons/instagram.png" alt="" aria-hidden="true" />
                  </a>
                </div>
              </aside>
            </div>
          </div>

          {isPillMenuOpen && selectedPillSection ? (
            <aside
              className="levitate-pill-menu__submenu levitate-pill-menu__submenu--side"
              id={`levitate-pill-submenu-${selectedPillSection.title.toLowerCase().replace(/\s+/g, "-")}`}
              aria-label={`${selectedPillSection.title} submenu`}
              ref={pillSubmenuRef}
              style={pillMenuStyle}
            >
              {selectedPillSection.links?.map((link) => (
                link.disabled ? (
                  <span aria-disabled="true" className="is-disabled" key={link.label}>
                    {link.label}
                  </span>
                ) : (
                  <a href={resolveHref(link.href ?? "#inicio", useRootLinks)} key={link.label} onClick={closePillMenu}>
                    {link.label}
                  </a>
                )
              ))}
            </aside>
          ) : null}
      </div>
    );

    const pillHeaderPortal = (
      <div
        className={`levitate-home-redesign levitate-home-nav-portal${
          tone === "light" ? " levitate-home-nav-portal--light" : ""
        }`}
      >
        {pillHeader}
      </div>
    );

    // Keep SSR and the first browser render identical before restoring the
    // existing body portal, which avoids clipping the fixed navigation.
    return portalReady && typeof document !== "undefined" ? createPortal(pillHeaderPortal, document.body) : pillHeaderPortal;
  }

  return (
    <div className="levitate-menu-shell">
      <header className="levitate-nav">
        <Logo useRootLinks={useRootLinks} />
        <nav
          aria-label="Navegación principal"
          onMouseMove={handleNavPointer}
          onPointerMove={handleNavPointer}
        >
          {navItems.map(renderNavItem)}
        </nav>

        <div className="levitate-classic-mobile-trigger-wrap" ref={capsuleMenuRef}>
          <button
            aria-controls="levitate-classic-mobile-menu"
            aria-expanded={isPillMenuOpen}
            className="levitate-classic-mobile-trigger"
            onClick={() => {
              if (isPillMenuOpen) {
                closePillMenu();
              } else {
                openPillMenu();
              }
            }}
            type="button"
          >
            <Grip aria-hidden="true" size={18} strokeWidth={2.25} />
            <span>Menú</span>
          </button>
        </div>

        {isPillMenuOpen ? (
          <div className="levitate-classic-mobile-menu" id="levitate-classic-mobile-menu" ref={pillMenuRef}>
            <button
              aria-label="Cerrar menú"
              className="levitate-classic-mobile-menu__close"
              onClick={closePillMenu}
              type="button"
            >
              <X aria-hidden="true" size={20} />
            </button>
            <nav aria-label="Navegación móvil">
              {pillMenuSections.map((section) => (
                section.links ? (
                  <section key={section.title}>
                    <strong>{section.title}</strong>
                    <div>
                      {section.links.map((link) => (
                        <a
                          href={resolveHref(link.href ?? "#inicio", useRootLinks)}
                          key={link.label}
                          onClick={closePillMenu}
                        >
                          {link.label}
                        </a>
                      ))}
                    </div>
                  </section>
                ) : (
                  <a
                    href={resolveHref(section.href ?? "#inicio", useRootLinks)}
                    key={section.title}
                    onClick={closePillMenu}
                  >
                    {section.title}
                  </a>
                )
              ))}
            </nav>
            <a
              className="levitate-classic-mobile-menu__documents-cta"
              href={resolveHref(documentsHubHref, useRootLinks)}
              onClick={closePillMenu}
            >
              <span className="levitate-classic-mobile-menu__documents-icon" aria-hidden="true">
                <FileText size={16} strokeWidth={2} />
              </span>
              <span className="levitate-classic-mobile-menu__documents-copy">
                <strong>Documentos</strong>
              </span>
            </a>
          </div>
        ) : null}
      </header>

      {dropdown && typeof document !== "undefined" ? createPortal(dropdown, document.body) : null}
    </div>
  );
}
