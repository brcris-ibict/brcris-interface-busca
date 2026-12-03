import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useTranslation } from "next-i18next";
import { Check, ChevronDown, Search } from "lucide-react";
import { normalizeSearch } from "../../lib/textSearch";

export type BrcrisSelectOption = {
  value: string;
  label: string;
};

type Props = {
  id: string;
  label: string;
  value: string;
  options: BrcrisSelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
};

export default function BrcrisSelect({
  id,
  label,
  value,
  options,
  onChange,
  disabled = false,
}: Props) {
  const { t } = useTranslation("common");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const selected = options.find((opt) => opt.value === value);
  const selectedLabel = selected?.label ?? "";

  const filtered = useMemo(() => {
    const term = normalizeSearch(query.trim());
    if (!term) return options;

    return options.filter((opt) =>
      normalizeSearch(opt.label).includes(term),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);

    return () => document.removeEventListener("mousedown", onPointerDown);

  }, [open]);

  useEffect(() => {
    if (!open) return;

    setQuery("");
    setActiveIndex(0);
    requestAnimationFrame(() => searchRef.current?.focus());

  }, [open]);

  // Fecha o menu se o campo for desabilitado com ele aberto
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  // #89: ao fechar pelo teclado ou escolhendo uma opção, o foco volta para o
  // botão do filtro. Sem isso o campo de busca do menu sai da tela com o
  // foco e ele cai no início da página.
  const closeAndFocusTrigger = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const selectOption = (nextValue: string) => {
    onChange(nextValue);
    closeAndFocusTrigger();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;

    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      closeAndFocusTrigger();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();

      setActiveIndex((prev) =>
        filtered.length ? (prev + 1) % filtered.length : 0,
      );

      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      setActiveIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0,
      );

      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const option = filtered[activeIndex];

      if (option) selectOption(option.value);
      
    }
  };

  return (
    <div
      className={`brcris-field brcris-select ${open ? "is-open" : ""}${disabled ? " is-disabled" : ""}`}
      ref={rootRef}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        // Fecha o menu quando o Tab leva o foco para fora do filtro. Um
        // clique em área sem foco manda o foco para um ancestral (o <main>
        // tem tabIndex=-1) ou para lugar nenhum: nesses casos quem decide é
        // o mousedown acima.
        const root = rootRef.current;
        const next = event.relatedTarget as Node | null;
        if (
          open &&
          root &&
          next &&
          !root.contains(next) &&
          !next.contains(root)
        ) {
          setOpen(false);
        }
      }}
    >
      {/* aria-disabled em vez de disabled: os filtros ficam bloqueados
          enquanto os dados carregam, logo depois da escolha. Com disabled,
          o botão perdia o foco nesse momento e ele caía no início da página. */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="brcris-field__control"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-disabled={disabled || undefined}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => !prev);
        }}
      >
        <span className="brcris-select__value">{selectedLabel}</span>
        <ChevronDown size={16} className="brcris-select__chevron" />
      </button>

      <label className="brcris-field__label" htmlFor={id}>
        {label}
      </label>

      {open ? (
        <div className="brcris-select__menu" id={`${id}-listbox`} role="listbox">
          <div className="brcris-select__search">
            <Search size={14} />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              placeholder={t("Search")}
              aria-label={t("Search")}
            />
          </div>

          <div className="brcris-select__options">
            {filtered.length === 0 ? (
              <div className="brcris-select__empty">{t("No options found")}</div>
            ) : (
              filtered.map((option, index) => {
                const isSelected = option.value === value;
                const isActive = index === activeIndex;

                return (
                  <button
                    key={`${option.value}-${option.label}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`brcris-select__option${isSelected ? " is-selected" : ""}${isActive ? " is-active" : ""}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectOption(option.value)}
                  >
                    <span>{option.label}</span>
                    {isSelected ? <Check size={14} /> : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
