export default function BrandLogo({ className = "", alt = "AInode" }) {
  return <img src="/logo-transparent.png" alt={alt} className={`block object-contain ${className}`} decoding="async" width="2172" height="724" />;
}
