import React from 'react';

export const PageContainer = ({ children, className = '', as: Component = 'div' }) => {
  return (
    <Component className={`w-full mx-auto px-4 sm:px-6 lg:px-10 2xl:px-14 ${className}`}>
      {children}
    </Component>
  );
};
