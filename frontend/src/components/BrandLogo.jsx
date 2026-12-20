export function BrandLogo({ dark = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        className={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="seGrad" x1="4" y1="6" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3979F6" />
            <stop offset="1" stopColor="#35C5D0" />
          </linearGradient>
        </defs>
        <path
          d="M8 16C8 10.477 12.477 6 18 6C23.523 6 28 10.477 28 16V27C28 28.657 26.657 30 25 30H19V18.5C19 16.567 17.433 15 15.5 15C13.567 15 12 16.567 12 18.5V30H11C9.343 30 8 28.657 8 27V16Z"
          fill="url(#seGrad)"
        />
        <rect x="13" y="21" width="5" height="9" rx="1.5" fill="#7CE7EE" fillOpacity="0.9" />
      </svg>
      <span className={`font-bold tracking-tight ${textSize} ${dark ? 'text-white' : 'text-navy'}`}>
        ServeEase
      </span>
    </span>
  );
}
