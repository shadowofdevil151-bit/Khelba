"use client";
import { forwardRef } from "react";

const InteractiveInput = forwardRef(function InteractiveInput(
  { onFocus, onBlur, className = "", ...props },
  ref
) {
  const handleFocus = (e) => {
    window.dispatchEvent(new Event("auth-input-focus"));
    onFocus?.(e);
  };
  const handleBlur = (e) => {
    window.dispatchEvent(new Event("auth-input-blur"));
    onBlur?.(e);
  };

  return (
    <input
      ref={ref}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={`field h-[52px] w-full pl-11 pr-4 text-base transition-all duration-300 placeholder:text-paper/30 focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.15)] focus:ring-2 focus:ring-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    />
  );
});

export const InteractivePasswordInput = forwardRef(function InteractivePasswordInput(
  { onFocus, onBlur, className = "", ...props },
  ref
) {
  const handleFocus = (e) => {
    window.dispatchEvent(new Event("auth-input-focus"));
    onFocus?.(e);
  };
  const handleBlur = (e) => {
    window.dispatchEvent(new Event("auth-input-blur"));
    onBlur?.(e);
  };

  return (
    <input
      ref={ref}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={`field h-[52px] w-full pl-11 pr-14 text-base transition-all duration-300 placeholder:text-paper/30 focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.15)] focus:ring-2 focus:ring-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    />
  );
});

export default InteractiveInput;