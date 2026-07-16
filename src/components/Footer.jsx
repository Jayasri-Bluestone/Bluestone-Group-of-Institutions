"use client";

import React from 'react';
import { 
  Facebook, Linkedin, Instagram, Youtube, 
  ArrowUp, Mail, MapPin, Phone, ExternalLink,
  ArrowRight
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { motion } from 'framer-motion';
import Logo from '../assets/BGOI Logo.png';

export function Footer() {
  const footerLinks = {
    company: [
      { label: 'About Us', href: '/about' },
      { label: 'Contact', href: '/contact' },
      { label: 'Gallery', href: '/gallery' },
      { label: 'Careers', href: '/career' },
      { label: 'Privacy Policy', href: '/bgoi-privacy-policy' },
    ],
    sectors: [
      { label: 'Preschool & Education', href: 'https://bluestoneinternationalpreschool.com/' },
      { label: 'Overseas Consulting', href: 'https://www.bluestoneoverseas.com/' },
      { label: 'IAS Academy', href: 'https://bluestoneiasacademy.com/' },
      { label: 'Placement Services', href: 'https://bluestoneplacements.com/' },
      { label: 'Tech Park', href: 'https://bluestonetechpark.com/' },
      { label: 'Elite Sports', href: 'https://www.bluestoneelitesports.com/' },
      { label: 'Language Hub', href: 'https://bluestonelanguagehub.com/' },
    ],
  };

  const socialLinks = [
    { icon: Linkedin, href: 'https://www.linkedin.com/company/bluestone-group-of-institutions', label: 'LinkedIn', color: 'hover:text-[#0077B5]' },
    { icon: FaWhatsapp, href: 'https://wa.me/917418176606', label: 'Whatsapp', color: 'hover:text-[#25D366]' },
    { icon: Instagram, href: 'https://www.instagram.com/bluestonegroupofinstitutions', label: 'Instagram', color: 'hover:text-[#E4405F]' },
    { icon: Facebook, href: 'https://www.facebook.com/bluestonegroupofinstitutions', label: 'Facebook', color: 'hover:text-[#1877F2]' },
    { icon: Youtube, href: 'https://www.youtube.com/@bluestoneeducation', label: 'YouTube', color: 'hover:text-[#FF0000]' },
  ];

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer className="bg-white text-slate-300 relative overflow-hidden border-t border-white/10">
      {/* Premium Ambient Glows */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-red-600/10 rounded-full filter blur-[150px] pointer-events-none mix-blend-screen animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-rose-600/10 rounded-full filter blur-[120px] pointer-events-none mix-blend-screen" />

      <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-20 pb-12 relative z-10">
        
        <div className="grid lg:grid-cols-12 gap-16 pb-16 border-b border-white/10">
          
          {/* Brand Info */}
          <div className="lg:col-span-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-4 mb-6">
                <img src={Logo} alt="Bluestone Logo" className="h-16 w-auto object-contain drop-shadow-lg" />
              </div>
              <p className="text-slate-400 text-md leading-relaxed max-w-sm font-medium">
                A global conglomerate dedicated to cross-industry excellence, transforming bold ideas into market-leading institutions across education, sports, and technology.
              </p>
            </div>
            
            <div className="flex gap-2">
              {socialLinks.map((social) => (
                <a 
                  key={social.label} 
                  href={social.href} 
                  target='_blank'
                  className={`w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 transition-all duration-300 hover:scale-110 hover:bg-white/10 ${social.color}`}
                >
                  <social.icon size={30} color='red' />
                </a>
              ))}
            </div>
          </div>

          {/* Links & Quick Contact */}
          <div className="lg:col-span-8 grid md:grid-cols-3 gap-12">
            
            {/* Dynamic Links Generation */}
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title} className="space-y-6">
                <h4 className="text-sm font-black text-red-500 uppercase tracking-[0.15em] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-600"></span>
                  {title}
                </h4>
                <ul className="space-y-4">
                  {links.map((link) => (
                    <li key={link.label}>
                      <a href={link.href} target="_blank" className="text-slate-400 hover:text-red-600 flex items-center group gap-3 transition-colors text-md font-semibold">
                        <ArrowRight size={14} className="text-red-600 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300" />
                        <span className="tracking-tight">{link.label}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Quick Contact Column */}
            <div className="space-y-6">
              <h4 className="text-sm font-black text-red-500 uppercase tracking-[0.15em] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-600"></span>
                Connect
              </h4>
              <div className="space-y-2">
                <ContactItem icon={<Phone size={16} />} text="+91 74181 76606" href="tel:+917418176606" />
                <ContactItem icon={<Mail size={16} />} text="info@bluestonegroupofinstitutions.com" href="mailto:info@bluestonegroupofinstitutions.com" />
                <ContactItem icon={<MapPin size={16} />} text="2nd Floor, Renaissance Terrace, Coimbatore" href="https://maps.app.goo.gl/S859EMpXn2gDygFH7" />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-red-500 text-xs font-bold uppercase tracking-[0.15em]">
            © {new Date().getFullYear()} Bluestone Group of Institutions.<span className='text-slate-500'> All rights reserved.</span>
          </p>
          <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-widest">
            <span>Powered by</span>
            <span className="text-red-500">Excellence</span>
          </div>
        </div>
      </div>

      {/* Floating Scroll to Top */}
      <motion.button
        onClick={scrollToTop}
        whileHover={{ scale: 1.1, y: -5 }}
        whileTap={{ scale: 0.9 }}
        className="fixed bottom-6 right-6 w-12 h-12 bg-gradient-to-br from-red-600 to-rose-700 text-white rounded-2xl flex items-center justify-center shadow-2xl shadow-red-600/30 z-50 border border-white/20 transition-all group overflow-hidden"
      >
        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
        <ArrowUp size={20} className="relative z-10" />
      </motion.button>
    </footer>
  );
}

// Minimal Premium Contact Item
function ContactItem({ icon, text, href }) {
  return (
    <a 
      href={href} 
      className="flex items-start gap-3 text-slate-400 group hover:text-red-500 transition-all p-3 rounded-xl bg-white/5 hover:bg-white/10"
    >
      <div className="mt-0.5 text-red-500 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <span className="text-md font-semibold leading-relaxed tracking-wide">
        {text}
      </span>
    </a>
  );
}