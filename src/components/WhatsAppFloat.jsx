import React from 'react';
import { FaWhatsapp } from 'react-icons/fa';

export function WhatsAppFloat() {
  return (
    <a
      href="https://wa.me/917418176606"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 left-6 z-50 flex items-center justify-center w-14 h-14 bg-[#25D366] text-white rounded-full shadow-[0_4px_20px_rgba(37,211,102,0.4)] hover:scale-110 hover:shadow-[0_8px_30px_rgba(37,211,102,0.6)] transition-all duration-300"
      aria-label="Chat with us on WhatsApp"
    >
      <FaWhatsapp size={32} />
      
      {/* Pulse Effect */}
      <span className="absolute inset-0 rounded-full animate-ping bg-[#25D366] opacity-30"></span>
    </a>
  );
}
