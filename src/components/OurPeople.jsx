"use client";

import React, { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import Slider from "react-slick";
import { motion } from "framer-motion";
import { API_BASE_URL } from "../apiConfig";
import lakshminarayanImg from "../assets/lakshminarayan.png";

import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

export function OurPeople() {
  const sliderRef = useRef(null);
  const [media, setMedia] = useState({});
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTeamMedia = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/media?category=our_teams`);
        const data = await response.json();
        const finalData = Array.isArray(data) ? data : data.data || [];

        const mappedMedia = {};
        finalData.forEach(item => {
          const key = item.alt_text?.trim();
          if (key) {
            if (item.url.startsWith('data:')) {
              mappedMedia[key] = item.url;
            } else {
              const fullUrl = item.url.startsWith('http') ? item.url : `${API_BASE_URL}/${item.url}`;
              mappedMedia[key] = `${fullUrl}?v=${Date.now()}`;
            }
          }
        });
        setMedia(mappedMedia);
      } catch (error) {
        console.error("Error fetching our_teams media:", error);
      } finally {
        setLoading(false);
      }
    };

    const fetchTeamMembers = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/our_people`);
        const data = await response.json();
        setTeam(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Error fetching our_people:", error);
      }
    };

    Promise.all([fetchTeamMedia(), fetchTeamMembers()]).finally(() => setLoading(false));
  }, []);

  const getImg = (key) => {
    if (key === 'lakshminarayan') return lakshminarayanImg;
    return media[key] || "https://placehold.co/600x800?text=Member+Photo";
  };

  const settings = {
    dots: true,
    infinite: team.length > 3,
    speed: 800,
    slidesToShow: 3,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 3000,
    pauseOnHover: true,
    centerMode: false,
    responsive: [
      { breakpoint: 1280, settings: { slidesToShow: 3 } },
      { breakpoint: 1024, settings: { slidesToShow: 2 } },
      { breakpoint: 640, settings: { slidesToShow: 1, centerMode: true, centerPadding: "40px" } },
    ],
  };

  return (
    <section className="py-24 bg-blue-50 relative overflow-hidden perspective-[2000px]">
      {/* Dynamic 3D ambient background for Light Theme */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <motion.div 
          animate={{ rotate: 360, scale: [1, 1.2, 1] }} 
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-[20%] -left-[10%] w-[50vw] h-[50vw] rounded-full bg-blue-300/30 blur-[120px]" 
        />
        <motion.div 
          animate={{ rotate: -360, scale: [1, 1.5, 1] }} 
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-[20%] -right-[10%] w-[40vw] h-[40vw] rounded-full bg-red-200/40 blur-[150px]" 
        />
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center mb-20">
          <motion.span 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-blue-200 text-blue-700 text-xs font-black uppercase tracking-[0.2em] mb-6 shadow-sm backdrop-blur-md"
          >
            Core Board
          </motion.span>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter"
          >
            Meet Our <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-red-500 to-rose-600">Leadership</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-slate-600 text-base md:text-lg max-w-2xl mx-auto mt-6 font-medium leading-relaxed"
          >
            Visionaries and industry leaders guiding Bluestone Group of Institutions toward excellence and innovation globally.
          </motion.p>
        </div>

        {loading ? (
          <div className="flex justify-center py-32">
            <Loader2 className="animate-spin text-red-600 drop-shadow-md" size={64} />
          </div>
        ) : (
          <div className="relative px-4 pb-20 max-w-full mx-auto">
            {team.length > 0 && (
              <>
                <button 
                  onClick={() => sliderRef.current?.slickPrev()} 
                  className="hidden md:flex absolute -left-4 xl:-left-8 top-1/2 -translate-y-1/2 z-30 w-14 h-14 bg-white/90 backdrop-blur border border-blue-100 text-blue-900 hover:text-red-600 hover:border-red-200 rounded-full items-center justify-center shadow-[0_10px_30px_rgba(15,23,42,0.1)] transition-all duration-300 hover:scale-110"
                  aria-label="Previous slide"
                >
                  <ChevronLeft size={24} />
                </button>
                <button 
                  onClick={() => sliderRef.current?.slickNext()} 
                  className="hidden md:flex absolute -right-4 xl:-right-8 top-1/2 -translate-y-1/2 z-30 w-14 h-14 bg-white/90 backdrop-blur border border-blue-100 text-blue-900 hover:text-red-600 hover:border-red-200 rounded-full items-center justify-center shadow-[0_10px_30px_rgba(15,23,42,0.1)] transition-all duration-300 hover:scale-110"
                  aria-label="Next slide"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
            
            <Slider ref={sliderRef} {...settings} className="leadership-slick-slider pb-10 px-2 md:px-6">
              {team.map((member, index) => {
                const imageUrl = member.image_data ? member.image_data : getImg(member.image_key);
                return (
                  <div key={index} className="px-4 py-10 outline-none">
                    <motion.div
                      whileHover={{ scale: 1.05, y: -10, zIndex: 10 }}
                      className="relative w-full aspect-[3/4] max-w-[340px] mx-auto overflow-hidden rounded-[2.5rem] group bg-white border border-blue-50 shadow-xl transition-all duration-500"
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      <img
                        src={imageUrl}
                        alt={member.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 filter group-hover:brightness-110"
                        onError={(e) => { e.target.src = "https://placehold.co/600x800/eeeeee/999999?text=BGOI"; }}
                      />
                      
                      {/* Dark gradient for text readability */}
                      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />
                      
                      <div 
                        className="absolute inset-0 flex flex-col justify-end p-8 z-20"
                        style={{ transform: "translateZ(40px)" }}
                      >
                        <h3 className="text-2xl font-black text-white leading-tight mb-3 drop-shadow-md">
                          {member.name}
                        </h3>
                        <span className="inline-block self-start px-3 py-1 bg-blue-100 text-blue-800 text-[10px] font-black uppercase tracking-[0.2em] rounded-full mb-4 shadow-sm border border-blue-200">
                          {member.position}
                        </span>
                        <div className="w-12 h-1 bg-red-500 rounded-full mb-4 group-hover:w-full group-hover:bg-gradient-to-r group-hover:from-red-500 group-hover:to-rose-500 transition-all duration-700 ease-out" />
                        
                      
                      </div>
                    </motion.div>
                  </div>
                );
              })}
            </Slider>
          </div>
        )}
      </div>
    </section>
  );
}