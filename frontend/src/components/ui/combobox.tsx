"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export interface ComboboxOption {
  id: string | number;
  name: string;
  disambiguation_note?: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  onSelect: (value: string) => void;
  placeholder?: string;
}

export function Combobox({ options, onSelect, placeholder }: ComboboxProps) {
  const [query, setQuery] = React.useState("");
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const listboxId = React.useId();
  const optionIdPrefix = React.useId();

  // Filtragem dinâmica local baseada na busca
  const filteredOptions = React.useMemo(() => {
    if (!query) return options;
    const lowerQuery = query.toLowerCase();
    return options.filter((option) =>
      option.name.toLowerCase().includes(lowerQuery)
    );
  }, [options, query]);

  // Reseta o item ativo sempre que a lista de opções ou busca mudar
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveIndex(-1);
  }, [query, options]);

  // Fecha o dropdown ao clicar fora do componente
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Máquina de estados de navegação por teclado (WAI-ARIA compliance)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter") {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((prev) => 
          prev < filteredOptions.length - 1 ? prev + 1 : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((prev) => 
          prev > 0 ? prev - 1 : filteredOptions.length - 1
        );
        break;
      case "Enter":
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < filteredOptions.length) {
          const selected = filteredOptions[activeIndex];
          onSelect(selected.id.toString());
          setQuery("");
          setIsOpen(false);
        }
        break;
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
        break;
      case "Tab":
        setIsOpen(false);
        break;
    }
  };

  const handleSelectOption = (option: ComboboxOption) => {
    onSelect(option.id.toString());
    setQuery("");
    setIsOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div 
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        className="relative"
      >
        <Input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 ? `${optionIdPrefix}-${activeIndex}` : undefined
          }
          className="pr-10 bg-background/50 border-border text-foreground font-semibold placeholder:text-muted-foreground"
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-muted-foreground text-xs select-none">
          ▼
        </div>
      </div>

      {/* DROPDOWN DE OPÇÕES */}
      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-border bg-card py-1 shadow-lg ring-1 ring-border focus:outline-none animate-in fade-in slide-in-from-top-1 duration-150">
          {filteredOptions.length > 0 ? (
            <ul 
              id={listboxId}
              role="listbox" 
              className="text-sm font-semibold text-foreground"
            >
              {filteredOptions.map((option, index) => {
                const isActive = index === activeIndex;
                return (
                  <li
                    key={option.id}
                    id={`${optionIdPrefix}-${index}`}
                    role="option"
                    aria-selected={isActive}
                    onClick={() => handleSelectOption(option)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      "relative cursor-pointer select-none py-2.5 pl-3 pr-9 transition-colors text-foreground",
                      isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted/40"
                    )}
                  >
                    <span className="block truncate font-medium">
                      {option.name}
                      {option.disambiguation_note && (
                        <span className={cn(
                          "ml-2 text-xs font-semibold",
                          isActive ? "text-primary-foreground/80" : "text-muted-foreground"
                        )}>
                          ({option.disambiguation_note})
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div 
              id={listboxId}
              role="status"
              className="py-3 px-4 text-sm text-muted-foreground italic text-center"
            >
              Nenhum resultado encontrado.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
