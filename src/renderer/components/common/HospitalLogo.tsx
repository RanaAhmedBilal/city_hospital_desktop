import React from 'react';
import { HOSPITAL_LOGO_DATA_URI, HOSPITAL_NAME_DEFAULT } from '../../../shared/constants/hospitalLogo';

export interface HospitalLogoProps {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
  alt?: string;
}

/**
 * Official Hospital Logo Component
 * Renders the high-definition circular emblem for City General & Maternity Hospital.
 */
export const HospitalLogo: React.FC<HospitalLogoProps> = ({
  size = 40,
  className = '',
  style = {},
  alt = HOSPITAL_NAME_DEFAULT,
}) => {
  const dimension = typeof size === 'number' ? `${size}px` : size;

  return (
    <img
      src={HOSPITAL_LOGO_DATA_URI}
      alt={alt}
      className={className}
      style={{
        width: dimension,
        height: dimension,
        minWidth: dimension,
        minHeight: dimension,
        objectFit: 'contain',
        display: 'inline-block',
        verticalAlign: 'middle',
        borderRadius: '50%',
        filter: 'drop-shadow(0 2px 6px rgba(46, 49, 146, 0.25))',
        flexShrink: 0,
        ...style,
      }}
    />
  );
};

export default HospitalLogo;
