"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

interface BackButtonProps {
  label?: string;
  className?: string;
  defaultUrl?: string;
}

export default function BackButton({ 
  label = "Kembali", 
  className = "",
  defaultUrl = "/"
}: BackButtonProps) {
  const router = useRouter();

  const handleBack = () => {
    // Cek apakah ada history sebelumnya
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push(defaultUrl);
    }
  };

  return (
    <button
      onClick={handleBack}
      className={`inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors ${className}`}
    >
      <ArrowLeft size={20} />
      <span>{label}</span>
    </button>
  );
}