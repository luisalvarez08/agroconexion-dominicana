import React from 'react';

export const BRAND_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-11-19_at_7.10.43_PM_ea84f0d3.jpeg';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'w-10 h-9',
}) => {
  return (
    <img
      src={BRAND_LOGO_URL}
      alt="Logo De Mano en Mano Marketplace"
      className={`${className} object-cover object-[50%_28%] rounded-lg border border-white/25 bg-[#FAF8F5]`}
    />
  );
};
