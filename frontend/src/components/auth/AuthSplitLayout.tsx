import React, { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Shield, ShieldCheck, Zap, Code } from 'lucide-react';
import { motion } from 'framer-motion';

interface AuthSplitLayoutProps {
  children: ReactNode;
}

export default function AuthSplitLayout({ children }: AuthSplitLayoutProps) {
  return (
    <div className="min-h-screen w-full flex bg-white font-sans text-black">
      {/* Left Panel - Form Area */}
      <div className="w-full lg:w-1/2 flex flex-col p-8 md:p-12 lg:p-24 relative bg-white">
        
        {/* Logo Header */}
        <div className="absolute top-8 left-8 md:top-12 md:left-12 flex items-center gap-2">
          <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <Shield className="w-6 h-6 text-black" />
            <span className="text-xl font-medium tracking-tight text-black">
              CyberLens
            </span>
          </Link>
        </div>

        {/* Content container (Form) */}
        <div className="w-full max-w-md mx-auto mt-24 lg:mt-32 flex flex-col items-start">
          {children}
        </div>
      </div>

      {/* Right Panel - Showcase Area */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#060b14] flex-col justify-center items-center relative overflow-hidden text-white border-l border-white/5">
        
        {/* Floating Animated Stickers */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <motion.div 
            className="absolute top-[20%] right-[15%] w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00ffd5] to-[#008f76] p-[2px] shadow-[0_0_40px_rgba(0,255,213,0.25)] rotate-12"
            animate={{ 
              y: [0, -15, 0], 
              rotate: [12, 18, 12] 
            }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="w-full h-full bg-[#060b14] rounded-2xl flex items-center justify-center">
              <Shield className="w-7 h-7 text-[#00ffd5]" />
            </div>
          </motion.div>

          <motion.div 
            className="absolute bottom-[25%] left-[10%] w-14 h-14 rounded-full bg-gradient-to-br from-[#8a76ff] to-[#4a36b5] p-[2px] shadow-[0_0_30px_rgba(138,118,255,0.25)] -rotate-12"
            animate={{ 
              y: [0, 15, 0],
              rotate: [-12, -5, -12] 
            }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          >
            <div className="w-full h-full bg-[#060b14] rounded-full flex items-center justify-center">
              <Code className="w-6 h-6 text-[#8a76ff]" />
            </div>
          </motion.div>

          <motion.div 
            className="absolute top-[45%] right-[5%] w-12 h-12 rounded-xl bg-gradient-to-br from-[#ff3366] to-[#b30033] p-[2px] shadow-[0_0_30px_rgba(255,51,102,0.25)] rotate-45"
            animate={{ 
              y: [0, -10, 0],
              rotate: [45, 55, 45] 
            }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          >
            <div className="w-full h-full bg-[#060b14] rounded-xl flex items-center justify-center">
               <Zap className="w-5 h-5 text-[#ff3366]" />
            </div>
          </motion.div>

          <motion.div 
            className="absolute top-[10%] left-[20%] w-10 h-10 rounded-lg bg-gradient-to-br from-[#ffd500] to-[#b39600] p-[2px] shadow-[0_0_20px_rgba(255,213,0,0.2)] -rotate-12"
            animate={{ 
              y: [0, 10, 0],
              rotate: [-12, -20, -12] 
            }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
          >
            <div className="w-full h-full bg-[#060b14] rounded-lg flex items-center justify-center">
               <ShieldCheck className="w-4 h-4 text-[#ffd500]" />
            </div>
          </motion.div>
        </div>

        {/* Animated Showcase Content */}
        <div className="z-10 flex flex-col items-center w-full max-w-[600px] px-8 bg-[#060b14]/50 backdrop-blur-[2px] rounded-3xl p-8">
          
          <motion.div
            className="text-center mb-6"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-gray-400 font-semibold text-xs tracking-[0.2em] uppercase mb-3">
              WITH CYBERLENS
            </p>
            <h2 className="text-[28px] font-medium tracking-tight text-white/90">
              Get everything you need to secure your infrastructure
            </h2>
          </motion.div>

          <motion.div 
            className="w-full rounded-md bg-[#131b2f] border border-dashed border-[#2a3655] p-8 mt-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className="grid grid-cols-3 divide-x divide-[#2a3655]/50">
              {/* Feature 1 */}
              <div className="flex flex-col items-center px-4 text-center">
                <div className="w-8 h-8 rounded bg-[#1e1941] flex items-center justify-center mb-4 text-[#8a76ff]">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="font-medium text-[13px] text-white/90 leading-tight">
                  Authenticated<br/>Scans
                </h3>
              </div>

              {/* Feature 2 */}
              <div className="flex flex-col items-center px-4 text-center">
                <div className="w-8 h-8 rounded bg-[#2b2b36] flex items-center justify-center mb-4 text-[#a3a3a3]">
                  <Zap className="w-4 h-4" />
                </div>
                <h3 className="font-medium text-[13px] text-white/90 leading-tight">
                  Full-power<br/>Scans
                </h3>
              </div>

              {/* Feature 3 */}
              <div className="flex flex-col items-center px-4 text-center">
                <div className="w-8 h-8 rounded bg-[#152e2a] flex items-center justify-center mb-4 text-[#3eb39e]">
                  <Code className="w-4 h-4" />
                </div>
                <h3 className="font-medium text-[13px] text-white/90 leading-tight">
                  Developer APIs +<br/>Webhooks
                </h3>
              </div>
            </div>

            <div className="mt-12 flex flex-col items-center border-t border-[#2a3655]/30 pt-8">
              <p className="text-white/80 text-[13px] mb-6">
                Access to Enterprise Scanners from
              </p>
              <div className="flex gap-8 items-center text-white/60">
                <span className="font-bold text-sm tracking-tight flex items-center gap-1">
                  <Shield className="w-4 h-4"/> tenable
                </span>
                <span className="font-bold text-sm tracking-tight flex items-center gap-1">
                  <Shield className="w-4 h-4"/> Greenbone
                </span>
                <span className="font-bold text-sm tracking-tight flex items-center gap-1">
                  <Shield className="w-4 h-4"/> OWASP ZAP
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
