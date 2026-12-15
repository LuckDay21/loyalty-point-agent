import React from 'react';
import { motion } from 'framer-motion';

const GlassCard = ({ children, className = '', hover = false, onClick }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      whileHover={hover ? { y: -3 } : undefined}
      onClick={onClick}
      className={`glass-effect rounded-2xl p-6 transition-colors duration-200 ${
        hover ? 'hover:border-white/20 hover:bg-white/[0.055]' : ''
      } ${className}`}
    >
      {children}
    </motion.div>
  );
};

export default GlassCard;
