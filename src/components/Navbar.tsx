import { Laptop, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "../contexts/ThemeContext";
import { withBasePath } from "../lib/basePath";
import dropdownStyle from "../styles/Dropdown.module.css";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/dashboards", label: "Dashboards" },
  { href: "/team", label: "Team" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/faq", label: "Faq" },
  { href: "/data-sources", label: "Data Sources" },
];

function Navbar() {
  const LANGUAGES = process.env.LANGUAGES?.split(",");
  const router = useRouter();
  const { t } = useTranslation("navbar");

  const { asPath, pathname } = router;
  const { resolvedTheme, setThemePreference, themePreference } = useTheme();
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const themeToggleRef = useRef<HTMLButtonElement>(null);
  const languageToggleRef = useRef<HTMLButtonElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const languageMenuRef = useRef<HTMLDivElement>(null);

  // Fecha o menu aberto quando o clique ou o foco vai para fora dele.
  useEffect(() => {
    if (!themeMenuOpen && !languageMenuOpen) return;

    const closeOnOutside = (event: Event) => {
      const target = event.target as Node | null;
      if (themeMenuOpen && !themeMenuRef.current?.contains(target)) {
        setThemeMenuOpen(false);
      }
      if (languageMenuOpen && !languageMenuRef.current?.contains(target)) {
        setLanguageMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("focusin", closeOnOutside);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("focusin", closeOnOutside);
    };
  }, [themeMenuOpen, languageMenuOpen]);
  const ibictLogoSrc =
    resolvedTheme === "dark"
      ? withBasePath("/logos/logo-ibict-pb.png")
      : withBasePath("/logos/logo-ibict.png");

  const themeIcon =
    themePreference === "dark" ? (
      <Moon size={18} />
    ) : themePreference === "light" ? (
      <Sun size={18} />
    ) : (
      <Laptop size={18} />
    );
  const themeLabel =
    themePreference === "dark"
      ? "Dark"
      : themePreference === "light"
        ? "Light"
        : "System";

  const changeTo = (lang: string) => lang;
  // #106: cada idioma aparece no próprio idioma (Português, English), com
  // lang para o leitor de tela pronunciar certo. O endereço da troca não leva
  // o "#" da página (por exemplo #main-content depois do link de pular).
  const LANGUAGE_NAMES: Record<string, string> = {
    "pt-BR": "Português",
    en: "English",
  };
  const pathWithoutHash = asPath.split("#")[0] || "/";
  const isNavItemActive = (href: string) =>
    href === "/"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  const getNavLinkClassName = (href: string) =>
    isNavItemActive(href) ? "nav-link active" : "nav-link";

  // #93: o <header> expõe a região "banner" com as marcas; o <nav> fica só
  // com os links e controles de navegação (menu, idioma e tema).
  return (
    <header className="navbar navbar-expand-lg py-0">
      <div className="container-fluid d-flex">
        <div className="flex-nowrap d-flex align-items-end flex-justify-content-between gap-3 ms-md-5">
          <a
            className="navbar-brand"
            href="https://www.gov.br/ibict/pt-br"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("Visit the Ibict website (opens in a new tab)")}
          >
            <picture className="navbar-logo">
              <img
                className="img-fluid ibict"
                src={ibictLogoSrc}
                alt=""
              />
            </picture>
          </a>
          <span className="divider"> </span>
          {/* #103: a marca leva à página inicial, como o item "Início" do
              menu. Os dois ficam em regiões diferentes (banner e navegação) e
              continuam úteis; o nome da marca diz o destino em vez de
              descrever a imagem. */}
          <Link
            href="/"
            className="navbar-brand"
            aria-label={t("BrCris — home page")}
          >
            <picture className="navbar-logo">
              <img
                className="img-fluid brcris"
                src={withBasePath("/logos/logo-brcris.png")}
                alt=""
              />
            </picture>
          </Link>

          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarNav"
            aria-controls="navbarNav"
            aria-expanded="false"
            aria-label={t("Navigation menu")}
          >
            <span className="navbar-toggler-icon"></span>
          </button>
        </div>
        <nav
          className="collapse navbar-collapse ms-md-4"
          id="navbarNav"
          aria-label={t("Main navigation")}
        >
          <div className="navbar-nav me-auto mb-2 mb-lg-0"></div>

          <ul className="navbar-nav nav nav-tabs">
            {NAV_ITEMS.map(({ href, label }) => {
              const isActive = isNavItemActive(href);

              return (
                <li className="nav-item me-2" key={href}>
                  <Link
                    href={href}
                    className={getNavLinkClassName(href)}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {t(label)}
                  </Link>
                </li>
              );
            })}
            <li className="nav-item me-2">
              <div
                ref={languageMenuRef}
                className={dropdownStyle.dropdown}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && languageMenuOpen) {
                    event.preventDefault();
                    setLanguageMenuOpen(false);
                    languageToggleRef.current?.focus();
                  }
                }}
              >
                <div className={dropdownStyle.flexCenter}>
                  <button
                    ref={languageToggleRef}
                    type="button"
                    className="nav-link d-flex align-items-center language-toggle-button"
                    aria-label={`${t(router.locale || "en")}, ${t("interface language")}`}
                    aria-expanded={languageMenuOpen}
                    aria-controls="language-menu"
                    onClick={() => setLanguageMenuOpen((open) => !open)}
                  >
                    {t(router.locale || "en")}
                    <svg
                      height="20"
                      width="20"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                      focusable="false"
                      className="css-tj5bde-Svg"
                    >
                      <path
                        fill="currentColor"
                        d="M4.516 7.548c0.436-0.446 1.043-0.481 1.576 0l3.908 3.747 3.908-3.747c0.533-0.481 1.141-0.446 1.574 0 0.436 0.445 0.408 1.197 0 1.615-0.406 0.418-4.695 4.502-4.695 4.502-0.217 0.223-0.502 0.335-0.787 0.335s-0.57-0.112-0.789-0.335c0 0-4.287-4.084-4.695-4.502s-0.436-1.17 0-1.615z"
                      ></path>
                    </svg>
                  </button>
                </div>
                <div
                  id="language-menu"
                  role="group"
                  aria-label={t("Interface language")}
                  className={`${dropdownStyle.dropdownContent} ${languageMenuOpen ? dropdownStyle.dropdownContentOpen : ""}`}
                >
                  {LANGUAGES?.map((lang) => (
                    <Link
                      href={pathWithoutHash}
                      locale={changeTo(lang)}
                      key={lang}
                      lang={lang}
                      hrefLang={lang}
                      className={
                        router.locale === lang
                          ? `${dropdownStyle.languageLink} ${dropdownStyle.activeItem}`
                          : dropdownStyle.languageLink
                      }
                      aria-current={router.locale === lang ? "true" : undefined}
                      onClick={() => setLanguageMenuOpen(false)}
                    >
                      {LANGUAGE_NAMES[lang] || t(lang)}
                    </Link>
                  ))}
                </div>
              </div>
            </li>
            <li className="nav-item me-2">
              <div
                ref={themeMenuRef}
                className={dropdownStyle.dropdown}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && themeMenuOpen) {
                    event.preventDefault();
                    setThemeMenuOpen(false);
                    themeToggleRef.current?.focus();
                  }
                }}
              >
                <div className={dropdownStyle.flexCenter}>
                  <button
                    ref={themeToggleRef}
                    type="button"
                    className="nav-link theme-toggle-button"
                    aria-label={t(`${themeLabel}, interface theme`)}
                    aria-expanded={themeMenuOpen}
                    aria-controls="theme-preference-menu"
                    onClick={() => setThemeMenuOpen((open) => !open)}
                  >
                    {themeIcon}
                    <span>{t("Theme")}</span>
                    <span className="theme-toggle-value">{t(themeLabel)}</span>
                    <svg
                      height="20"
                      width="20"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                      focusable="false"
                      className="css-tj5bde-Svg"
                    >
                      <path
                        fill="currentColor"
                        d="M4.516 7.548c0.436-0.446 1.043-0.481 1.576 0l3.908 3.747 3.908-3.747c0.533-0.481 1.141-0.446 1.574 0 0.436 0.445 0.408 1.197 0 1.615-0.406 0.418-4.695 4.502-4.695 4.502-0.217 0.223-0.502 0.335-0.787 0.335s-0.57-0.112-0.789-0.335c0 0-4.287-4.084-4.695-4.502s-0.436-1.17 0-1.615z"
                      ></path>
                    </svg>
                  </button>
                </div>
                <div
                  id="theme-preference-menu"
                  role="group"
                  aria-label={t("Theme mode")}
                  className={`${dropdownStyle.dropdownContent} ${themeMenuOpen ? dropdownStyle.dropdownContentOpen : ""}`}
                >
                  <button
                    type="button"
                    className={`d-flex align-items-center ${dropdownStyle.dropdownAction} ${themePreference === "system" ? dropdownStyle.activeItem : ""}`.trim()}
                    onClick={() => {
                      setThemePreference("system");
                      setThemeMenuOpen(false);
                      themeToggleRef.current?.focus();
                    }}
                  >
                    <Laptop size={18} /> {t("System")}
                  </button>
                  <button
                    type="button"
                    className={`d-flex align-items-center ${dropdownStyle.dropdownAction} ${themePreference === "light" ? dropdownStyle.activeItem : ""}`.trim()}
                    onClick={() => {
                      setThemePreference("light");
                      setThemeMenuOpen(false);
                      themeToggleRef.current?.focus();
                    }}
                  >
                    <Sun size={18} /> {t("Light")}
                  </button>
                  <button
                    type="button"
                    className={`d-flex align-items-center ${dropdownStyle.dropdownAction} ${themePreference === "dark" ? dropdownStyle.activeItem : ""}`.trim()}
                    onClick={() => {
                      setThemePreference("dark");
                      setThemeMenuOpen(false);
                      themeToggleRef.current?.focus();
                    }}
                  >
                    <Moon size={18} /> {t("Dark")}
                  </button>
                </div>
              </div>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
