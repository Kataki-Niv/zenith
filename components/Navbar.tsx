"use client";


import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ChevronDown, Menu, Sun, X } from "lucide-react";
import { ZENITH_SERVICES } from "@/lib/services";

const NAV_LINKS = [
  { id: "get-started", label: "Get Started" },
  { id: "features", label: "Intelligence" },
  { id: "how-it-works", label: "Why Zenith" },
  { id: "intelligence", label: "Features" },
  { id: "testimonials", label: "Testimonials" },
  { id: "pricing", label: "Pricing" },
  { id: "faq", label: "FAQ" },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const servicesMenuRef = useRef<HTMLDivElement | null>(null);

  const syncLoginState = useCallback(() => {
    const loginState = localStorage.getItem("isLoggedIn");
    setIsLoggedIn(loginState === "true");
  }, []);

  // Scroll detection
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Login detection
  useEffect(() => {
    const handleStorageChange = () => syncLoginState();

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("auth-changed", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("auth-changed", handleStorageChange);
    };
  }, [syncLoginState]);

  useEffect(() => {
    const id = window.setTimeout(syncLoginState, 0);
    return () => window.clearTimeout(id);
  }, [pathname, syncLoginState]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        servicesMenuRef.current &&
        !servicesMenuRef.current.contains(event.target as Node)
      ) {
        setIsServicesOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("redirectAfterLogin");
    setIsLoggedIn(false);
    window.dispatchEvent(new Event("auth-changed"));
    router.push("/");
  };

  const scrollToId = (id?: string) => {
    if (!id) return;

    if (pathname !== "/") {
      router.push("/");
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 300);
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const navigateProtected = (path: string) => {
    setIsOpen(false);
    setIsServicesOpen(false);

    if (!isLoggedIn) {
      localStorage.setItem("redirectAfterLogin", path);
      router.push("/login");
      return;
    }

    router.push(path);
  };

  return (
    <nav
      className={`fixed top-0 w-full z-50 transition-all duration-300 border-b ${
        isScrolled
           ? "bg-[#030303]/80 backdrop-blur-xl border-white/10 py-4"
           : "bg-transparent border-transparent py-6"
      }`}
    >
      <div className="max-w-[84rem] mx-auto px-16 lg:px-20 flex items-center justify-between">
        {/* Brand */}
        <div
          className="flex items-center gap-3 cursor-pointer group -ml-2"
          onClick={() => {
            router.push("/");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
            <Sun size={22} className="text-black" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">
            Zenith
          </span>
        </div>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-8 whitespace-nowrap">
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              onClick={() => scrollToId(link.id)}
              className="text-sm font-medium text-gray-400 hover:text-white transition-colors"
            >
              {link.label}
            </button>
          ))}
          <div className="relative" ref={servicesMenuRef}>
            <button
              type="button"
              onClick={() => setIsServicesOpen((value) => !value)}
              aria-expanded={isServicesOpen}
              aria-haspopup="menu"
              className="flex items-center gap-1 text-sm font-medium text-gray-400 hover:text-white transition-colors"
            >
              Services
              <ChevronDown
                size={15}
                className={`transition-transform ${isServicesOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isServicesOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-4 w-80 overflow-hidden rounded-2xl border border-white/10 bg-[#050808]/95 p-2 shadow-2xl shadow-black/40 backdrop-blur-xl"
              >
                {ZENITH_SERVICES.map((service) => (
                  <button
                    key={service.id}
                    type="button"
                    role="menuitem"
                    onClick={() => navigateProtected(service.href)}
                    className="block w-full rounded-xl px-4 py-3 text-left transition hover:bg-white/[0.06]"
                  >
                    <span className="block text-sm font-semibold text-white">
                      {service.name}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-gray-400">
                      {service.description}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-5">
          {!isLoggedIn ? (
            <button
              onClick={() => router.push("/login")}
              className="text-sm font-medium text-gray-300 hover:text-white transition"
            >
              Sign In
            </button>
          ) : (
            <button
              onClick={handleLogout}
              className="text-sm font-medium text-gray-400 hover:text-white transition"
            >
              Log Out
            </button>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          className="lg:hidden text-white"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-label="Toggle navigation menu"
        >
          {isOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {isOpen && (
        <div className="lg:hidden mx-4 mt-2 rounded-2xl border border-white/10 bg-[#050808]/95 p-4 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <div className="grid gap-1">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  scrollToId(link.id);
                }}
                className="rounded-xl px-4 py-3 text-left text-sm font-medium text-gray-300 hover:bg-white/[0.06] hover:text-white"
              >
                {link.label}
              </button>
            ))}
          </div>

          <div className="mt-3 border-t border-white/10 pt-3">
            <p className="px-4 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
              Services
            </p>
            {ZENITH_SERVICES.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => navigateProtected(service.href)}
                className="block w-full rounded-xl px-4 py-3 text-left transition hover:bg-white/[0.06]"
              >
                <span className="block text-sm font-semibold text-white">
                  {service.name}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-gray-400">
                  {service.description}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
