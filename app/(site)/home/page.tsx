import Link from "next/link";
import {
  ArrowRight,
  BarChart,
  CreditCard,
  FolderOpen,
  Package,
  ShoppingCart,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";
import BrandMark from "../../components/BrandMark";
import styles from "./home.module.css";

type IconComponent = LucideIcon;

const trustItems = [
  "Product catalogs",
  "Buyer RFQs",
  "Merchant quotations",
  "Order management",
];

const supplierCapabilities = [
  { title: "Product catalog", description: "Present your products and availability." },
  { title: "Buyer RFQs", description: "Review requests and respond with an offer." },
  { title: "Quotations", description: "Keep pricing and responses organized." },
  { title: "Orders", description: "Follow order progress in your workspace." },
];

const benefits: Array<{
  icon: IconComponent;
  title: string;
  description: string;
}> = [
  {
    icon: Users,
    title: "Reach verified buyers",
    description:
      "Connect with buyers across East Africa and prepare to serve international markets.",
  },
  {
    icon: FolderOpen,
    title: "Receive RFQs instantly",
    description:
      "Review relevant requests and respond with clear, competitive quotations.",
  },
  {
    icon: Package,
    title: "Manage inventory efficiently",
    description:
      "Keep product details, availability, and your digital catalog organized.",
  },
  {
    icon: Store,
    title: "Grow across borders",
    description:
      "Build from regional trade toward international markets and new partnerships.",
  },
];

const workflow: Array<{
  icon: IconComponent;
  title: string;
  description: string;
}> = [
  { icon: Users, title: "Buyer creates an RFQ", description: "A buyer shares products, quantities, and requirements." },
  { icon: FolderOpen, title: "Merchants receive requests", description: "Relevant opportunities reach merchant workspaces." },
  { icon: BarChart, title: "Submit quotations", description: "Respond with pricing, availability, and lead times." },
  { icon: Store, title: "Buyer selects an offer", description: "The buyer reviews quotations and chooses a merchant." },
  { icon: ShoppingCart, title: "Order processing", description: "Both businesses follow the order through fulfillment." },
  { icon: CreditCard, title: "Payment completion", description: "Payment details stay connected to the order." },
];

const platformFeatures: Array<{
  icon: IconComponent;
  title: string;
  description: string;
  index: string;
}> = [
  {
    icon: Package,
    title: "Product catalog management",
    description: "Present products, pricing, and availability in one organized catalog.",
    index: "01",
  },
  {
    icon: FolderOpen,
    title: "RFQ & quotation center",
    description: "Keep buyer requests and merchant responses easy to track.",
    index: "02",
  },
  {
    icon: ShoppingCart,
    title: "Order management",
    description: "Follow orders from confirmation through fulfillment and payment.",
    index: "03",
  },
  {
    icon: BarChart,
    title: "Analytics & insights",
    description: "See useful business activity and make informed next steps.",
    index: "04",
  },
];

const tradeComparison = [
  {
    area: "Buyer requests",
    traditional: "Requests handled across calls and messages",
    jamboBridge: "RFQs gathered in a merchant workspace",
  },
  {
    area: "Quotations",
    traditional: "Offers prepared and followed up separately",
    jamboBridge: "Responses organized around buyer requests",
  },
  {
    area: "Order follow-up",
    traditional: "Updates tracked across separate conversations",
    jamboBridge: "Order progress managed alongside merchant work",
  },
];

// Simplified Natural Earth country outlines projected into the map viewBox.
const regionalCountryShapes: Array<{
  name: string;
  featured: boolean;
  path: string;
}> = [
  { name: "Tanzania", featured: true, path: "M191.2,122.7 L240.6,147.4 L241.5,154.0 L260.1,165.5 L254.1,179.7 L254.9,186.2 L263.2,190.4 L263.6,193.4 L260.0,200.3 L259.9,209.3 L269.8,227.9 L274.6,230.4 L264.3,237.1 L250.1,241.5 L242.3,241.3 L237.6,244.8 L228.6,245.1 L225.2,246.5 L209.6,243.3 L199.8,244.2 L196.1,228.6 L189.1,220.0 L176.4,217.9 L150.1,207.7 L143.1,193.2 L135.6,186.7 L133.0,180.1 L134.3,174.1 L131.9,163.5 L137.3,163.0 L150.3,150.4 L150.2,146.6 L147.4,144.0 L146.6,139.5 L150.4,138.1 L151.1,131.3 L145.9,124.8 L150.5,123.4 L191.2,122.7Z" },
  { name: "DR Congo", featured: true, path: "M131.9,163.5 L134.3,174.1 L133.0,180.1 L135.6,186.7 L143.1,193.2 L150.1,207.7 L145.0,206.5 L124.1,209.8 L120.3,217.1 L123.3,222.2 L119.3,247.4 L131.9,253.9 L135.5,251.8 L136.6,264.2 L126.6,264.1 L116.5,252.9 L106.6,251.3 L103.6,245.3 L95.7,248.9 L85.3,247.3 L80.9,242.1 L66.6,241.3 L65.8,237.7 L55.4,236.7 L38.5,239.2 L39.2,225.5 L34.9,221.3 L33.9,214.2 L35.8,207.3 L33.2,202.8 L33.0,195.6 L17.2,195.7 L18.3,191.6 L11.7,191.6 L11.0,193.6 L2.9,194.0 L-2.3,203.6 L-9.5,202.0 L-22.4,204.5 L-30.3,194.8 L-37.3,179.3 L-75.6,179.2 L-89.3,181.9 L-91.1,178.3 L-87.8,177.1 L-87.4,172.1 L-85.3,169.1 L-80.6,166.7 L-77.1,167.9 L-72.7,163.5 L-65.6,163.6 L-64.8,166.9 L-59.9,168.9 L-41.4,152.4 L-41.9,142.9 L-36.2,131.8 L-21.7,120.3 L-20.2,116.6 L-17.8,108.4 L-18.4,101.9 L-16.8,91.7 L-10.4,78.4 L-8.4,63.4 L-3.4,57.6 L3.6,53.9 L22.6,62.0 L41.8,65.4 L47.4,57.6 L53.4,58.7 L67.8,53.0 L73.0,55.4 L77.2,55.1 L79.1,52.3 L84.0,51.3 L102.1,52.8 L106.4,51.6 L114.2,61.1 L120.1,62.4 L123.6,60.5 L129.6,61.3 L136.8,58.8 L139.9,63.8 L151.3,71.4 L150.6,84.8 L155.8,86.4 L146.6,93.5 L138.9,104.9 L138.2,114.1 L135.1,118.5 L135.0,127.2 L131.3,130.4 L130.8,137.2 L129.0,138.1 L127.8,144.4 L131.1,149.6 L131.9,163.5Z" },
  { name: "Somalia", featured: false, path: "M291.1,131.1 L283.4,121.6 L283.3,79.7 L298.2,63.1 L306.5,62.8 L318.1,54.7 L335.0,54.2 L371.8,19.7 L386.7,3.1 L386.8,-19.5 L403.9,-22.6 L410.0,-26.5 L414.9,-26.5 L414.1,-10.6 L411.3,-6.5 L407.7,6.0 L393.4,33.5 L382.2,50.4 L355.8,78.9 L311.3,108.4 L297.0,122.3 L291.1,131.1Z" },
  { name: "Kenya", featured: true, path: "M260.1,165.5 L241.5,154.0 L240.6,147.4 L191.2,122.7 L191.1,110.5 L201.2,98.2 L206.0,89.8 L198.7,70.9 L192.6,62.9 L209.4,48.4 L216.1,50.4 L216.1,56.8 L220.6,60.6 L229.6,60.6 L246.1,70.4 L253.2,70.2 L264.8,72.4 L268.6,67.6 L280.5,62.8 L285.7,66.7 L294.6,66.7 L283.3,79.7 L283.4,121.6 L291.1,131.1 L282.0,135.7 L278.8,140.5 L273.9,141.3 L272.1,149.4 L267.9,154.1 L265.4,161.7 L260.1,165.5Z" },
  { name: "Central African Republic", featured: false, path: "M106.4,51.6 L102.1,52.8 L84.0,51.3 L79.1,52.3 L77.2,55.1 L73.0,55.4 L67.8,53.0 L53.4,58.7 L47.4,57.6 L41.8,65.4 L22.6,62.0 L3.6,53.9 L-3.4,57.6 L-8.4,63.4 L-9.6,71.4 L-26.8,68.9 L-34.5,75.0 L-41.3,85.7 L-43.3,77.1 L-49.2,73.4 L-54.0,67.5 L-55.1,63.3 L-61.3,57.3 L-60.2,53.9 L-61.5,49.1 L-60.5,40.1 L-57.4,38.1 L-50.9,26.4 L-40.1,25.5 L-37.7,22.6 L-32.3,25.4 L-16.0,21.0 L-3.7,12.5 L-4.9,8.4 L-1.3,7.4 L11.3,8.1 L23.5,2.8 L32.9,-9.8 L39.5,-14.4 L47.7,-16.4 L49.2,-11.5 L56.7,-4.3 L56.7,0.4 L54.6,5.2 L55.5,8.8 L77.0,21.8 L77.1,25.5 L91.3,36.5 L94.6,43.4 L104.3,47.9 L106.4,51.6Z" },
  { name: "Zambia", featured: false, path: "M150.1,207.7 L176.4,217.9 L182.5,223.0 L185.8,232.8 L181.0,245.2 L183.5,254.8 L179.4,258.8 L175.4,269.4 L182.3,272.4 L142.8,281.9 L144.1,290.1 L134.2,291.7 L126.8,296.2 L125.2,300.2 L120.6,301.1 L102.1,318.0 L78.9,315.7 L71.4,311.3 L62.9,310.7 L52.3,313.3 L35.0,296.7 L35.6,260.1 L62.7,260.2 L61.6,256.3 L63.5,251.9 L61.3,246.6 L62.7,241.0 L61.4,237.4 L65.8,237.7 L66.6,241.3 L80.9,242.1 L85.3,247.3 L95.7,248.9 L103.6,245.3 L106.6,251.3 L116.5,252.9 L126.6,264.1 L136.6,264.2 L135.5,251.8 L131.9,253.9 L119.3,247.4 L123.3,222.2 L120.3,217.1 L124.1,209.8 L127.5,208.4 L145.0,206.5 L150.1,207.7Z" },
  { name: "Malawi", featured: false, path: "M176.4,217.9 L189.1,220.0 L196.1,228.6 L199.8,244.2 L196.1,253.0 L199.8,267.9 L204.3,267.8 L209.0,271.5 L214.4,279.8 L215.5,294.6 L209.9,297.0 L205.9,305.0 L197.5,297.9 L196.5,289.8 L199.2,284.4 L198.5,279.8 L193.3,276.9 L189.8,277.9 L175.4,269.4 L179.4,258.8 L183.5,254.8 L181.0,245.2 L185.8,232.8 L182.5,223.0 L176.4,217.9Z" },
  { name: "Mozambique", featured: false, path: "M199.8,244.2 L209.6,243.3 L225.2,246.5 L228.6,245.1 L237.6,244.8 L242.3,241.3 L250.1,241.5 L264.3,237.1 L274.6,230.4 L276.7,235.6 L278.3,275.1 L280.6,280.7 L271.7,296.9 L263.4,304.0 L236.8,314.0 L222.2,326.3 L217.2,328.4 L208.1,336.6 L202.7,339.3 L201.6,347.5 L207.8,356.2 L210.5,366.4 L212.8,365.8 L212.4,377.1 L210.3,382.4 L213.4,384.4 L211.5,389.2 L206.0,393.3 L179.7,403.4 L174.0,407.6 L175.1,412.5 L178.4,413.2 L177.3,419.3 L167.4,419.2 L163.3,404.8 L165.6,392.0 L156.0,367.6 L169.7,354.6 L173.1,346.3 L175.1,345.2 L176.5,338.5 L174.5,335.1 L177.5,318.5 L177.5,304.0 L170.8,300.3 L164.6,299.4 L161.8,296.6 L155.7,294.2 L144.9,294.4 L142.8,281.9 L182.3,272.4 L189.8,277.9 L193.3,276.9 L198.5,279.8 L199.2,284.4 L196.5,289.8 L197.5,297.9 L205.9,305.0 L209.9,297.0 L215.5,294.6 L214.4,279.8 L209.0,271.5 L204.3,267.8 L199.8,267.9 L196.1,253.0 L199.8,244.2Z" },
  { name: "Angola", featured: false, path: "M-80.6,166.7 L-85.3,169.1 L-87.4,172.1 L-87.8,177.1 L-91.1,178.3 L-94.6,169.7 L-85.4,162.8 L-80.6,166.7Z M-89.3,181.9 L-75.6,179.2 L-37.3,179.3 L-30.3,194.8 L-22.4,204.5 L-9.5,202.0 L-2.3,203.6 L2.9,194.0 L11.0,193.6 L11.7,191.6 L18.3,191.6 L17.2,195.7 L33.0,195.6 L33.2,202.8 L35.8,207.3 L33.9,214.2 L34.9,221.3 L39.2,225.5 L38.5,239.2 L55.4,236.7 L61.4,237.4 L62.7,241.0 L61.3,246.6 L63.5,251.9 L61.6,256.3 L62.7,260.2 L35.6,260.1 L35.0,296.7 L52.3,313.3 L28.4,318.0 L-3.1,316.3 L-12.1,310.8 L-66.7,312.1 L-74.5,306.9 L-82.9,306.6 L-97.0,310.7 L-98.2,303.5 L-91.2,277.9 L-83.9,262.8 L-72.3,250.2 L-70.9,241.7 L-71.6,235.2 L-75.5,231.0 L-82.1,217.2 L-77.4,210.2 L-84.0,191.4 L-90.5,184.1 L-89.3,181.9Z" },
  { name: "Burundi", featured: true, path: "M146.6,139.5 L147.4,144.0 L150.2,146.6 L150.3,150.4 L137.3,163.0 L131.9,163.5 L131.1,149.6 L127.8,144.4 L135.7,145.3 L139.7,138.8 L146.6,139.5Z" },
  { name: "Ethiopia", featured: false, path: "M371.8,19.7 L335.0,54.2 L318.1,54.7 L306.5,62.8 L298.2,63.1 L294.6,66.7 L285.7,66.7 L280.5,62.8 L268.6,67.6 L264.8,72.4 L253.2,70.2 L246.1,70.4 L229.6,60.6 L220.6,60.6 L216.1,56.8 L216.1,50.4 L209.4,48.4 L201.7,35.9 L195.8,33.3 L193.5,28.7 L186.9,23.0 L178.9,22.2 L183.3,15.7 L190.2,15.4 L192.2,11.9 L192.0,1.5 L195.8,-10.5 L202.0,-13.7 L208.9,-27.2 L216.7,-32.9 L222.0,-44.2 L224.1,-54.1 L239.2,-51.7 L243.3,-60.3 L251.2,-55.1 L258.8,-57.8 L261.9,-55.4 L270.8,-55.2 L282.2,-50.6 L291.3,-42.9 L301.1,-32.5 L292.1,-22.0 L293.3,-15.3 L303.7,-16.0 L306.6,-13.9 L303.8,-9.8 L318.3,6.1 L360.8,19.8 L371.8,19.7Z" },
  { name: "Uganda", featured: true, path: "M191.2,122.7 L150.5,123.4 L138.2,128.3 L135.0,127.2 L135.1,118.5 L138.2,114.1 L138.9,104.9 L146.6,93.5 L155.8,86.4 L150.6,84.8 L151.3,71.4 L156.7,68.3 L165.0,70.8 L175.4,68.1 L184.6,68.2 L192.6,62.9 L198.7,70.9 L206.0,89.8 L201.2,98.2 L191.1,110.5 L191.2,122.7Z" },
  { name: "Rwanda", featured: true, path: "M145.9,124.8 L151.1,131.3 L150.4,138.1 L146.6,139.5 L139.7,138.8 L135.7,145.3 L127.8,144.4 L129.0,138.1 L130.8,137.2 L131.3,130.4 L135.0,127.2 L138.2,128.3 L145.9,124.8Z" },
  { name: "South Sudan", featured: false, path: "M151.3,71.4 L139.9,63.8 L136.8,58.8 L129.6,61.3 L123.6,60.5 L120.1,62.4 L114.2,61.1 L104.3,47.9 L94.6,43.4 L91.3,36.5 L77.1,25.5 L77.0,21.8 L61.0,12.6 L69.5,9.2 L72.8,-1.1 L76.4,-6.4 L85.8,-8.0 L94.7,1.9 L98.3,2.9 L103.0,0.9 L112.3,1.3 L114.1,3.7 L127.1,3.7 L127.5,1.3 L134.2,-0.9 L135.5,-4.2 L140.5,-6.6 L151.4,0.1 L158.1,-1.1 L171.7,-15.7 L170.6,-22.6 L167.5,-25.9 L175.3,-26.5 L176.2,-29.1 L182.2,-28.3 L180.6,-19.8 L182.2,-11.5 L188.9,-7.0 L190.2,2.7 L192.0,2.9 L192.2,11.9 L190.2,15.4 L183.3,15.7 L178.9,22.2 L186.9,23.0 L193.5,28.7 L195.8,33.3 L201.7,35.9 L209.4,48.4 L184.6,68.2 L175.4,68.1 L165.0,70.8 L156.7,68.3 L151.3,71.4Z" },
];

const featuredCountryFills: Record<string, string> = {
  "DR Congo": "#dcefe9",
  Uganda: "#cce8dc",
  Kenya: "#e5f2eb",
  Rwanda: "#b9decc",
  Burundi: "#d0eadd",
  Tanzania: "#d8eee2",
};

function Icon({
  icon: IconView,
  size = 22,
  className,
}: {
  icon: IconComponent;
  size?: number;
  className?: string;
}) {
  return (
    <IconView
      aria-hidden="true"
      className={className}
      size={size}
      strokeWidth={1.8}
    />
  );
}

function EastAfricaMap() {
  return (
    <svg
      className={styles.mapSvg}
      viewBox="0 0 360 280"
      role="img"
      aria-labelledby="east-africa-map-title east-africa-map-description"
    >
      <title id="east-africa-map-title">East African country map</title>
      <desc id="east-africa-map-description">
        Country borders show the Democratic Republic of the Congo, Uganda,
        Kenya, Rwanda, Burundi, and Tanzania. Dashed lines illustrate regional
        trade connections, not measured shipping routes.
      </desc>
      <defs>
        <pattern id="map-grid" width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M18 0H0V18" fill="none" stroke="#dbe8e2" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="360" height="280" rx="18" fill="url(#map-grid)" opacity="0.55" />
      <g fillRule="evenodd" strokeLinejoin="round">
        {[...regionalCountryShapes]
          .sort((a, b) => Number(a.featured) - Number(b.featured))
          .map((country) => (
            <path
              key={country.name}
              d={country.path}
              style={{
                fill: country.featured
                  ? featuredCountryFills[country.name]
                  : "#f2f6f2",
              }}
              className={
                country.featured
                  ? styles.mapCountryFeatured
                  : styles.mapCountryContext
              }
            />
          ))}
      </g>
      <g className={styles.mapRoutes}>
        <path d="M263 190 Q241 148 229 126" />
        <path d="M263 190 Q214 127 174 108" />
        <path d="M263 190 Q193 141 139 134" />
        <path d="M263 190 Q194 158 132 151" />
        <path d="M263 190 Q177 137 130 131" />
      </g>
      <g className={styles.mapNodes}>
        <circle cx="130" cy="131" r="3" />
        <circle cx="174" cy="108" r="3" />
        <circle cx="139" cy="134" r="3" />
        <circle cx="132" cy="151" r="3" />
        <circle cx="229" cy="126" r="3" />
        <circle cx="263" cy="190" r="4" />
      </g>
      <g className={styles.mapLabels}>
        <text x="76" y="157">DR Congo</text>
        <text x="171" y="96">Uganda</text>
        <text x="245" y="109">Kenya</text>
        <text x="140" y="130">Rwanda</text>
        <text x="139" y="160">Burundi</text>
        <text x="211" y="211">Tanzania</text>
      </g>
      <g className={styles.mapCaption}>
        <text x="12" y="20">EAST AFRICA · BUSINESS NETWORK</text>
        <text x="250" y="269">ILLUSTRATIVE ROUTES</text>
      </g>
    </svg>
  );
}

export default function HomePage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>
              <span className={styles.eyebrowRule} />
              JAMBOBRIDGE TURKEY · MERCHANT PLATFORM
            </p>
            <h1>
              Expand your business across East Africa{" "}
              <span>and Türkiye.</span>
            </h1>
            <p className={styles.heroText}>
              Showcase your products, respond to buyer RFQs, manage quotations,
              and follow orders with JamboBridge Turkey. We connect East
              African trade with Türkiye, with JamboBridge Global planned for
              future markets.
            </p>
            <div className={styles.heroActions}>
              <Link className={styles.primaryButton} href="/signup">
                Become a Merchant <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a className={styles.secondaryButton} href="#features">
                Explore the Platform
              </a>
            </div>
            <p className={styles.heroNote}>
              Built for ambitious merchants, manufacturers, and distributors.
            </p>
          </div>

          <div className={styles.heroVisual} id="demo-preview">
            <div className={styles.mapCard}>
              <div className={styles.visualCardHeading}>
                <span className={styles.visualIcon}>
                  <Store size={17} aria-hidden="true" />
                </span>
                <span>
                  <strong>JamboBridge Turkey</strong>
                  <small>East Africa–Türkiye trade network</small>
                </span>
                <span className={styles.marketBadge}>TRADE FOCUS</span>
              </div>
              <EastAfricaMap />
              <div className={styles.mapLegend}>
                <span className={styles.networkLegend}>
                  <i /> East African merchant and buyer network
                </span>
                <div className={styles.globalExpansion}>
                  <span className={styles.expansionLabel}>PLATFORM ROADMAP</span>
                  <div className={styles.expansionSteps}>
                    <span>
                      <small>FIRST PLATFORM</small>
                      <strong>JamboBridge Turkey</strong>
                      <em>East Africa ↔ Türkiye</em>
                    </span>
                    <ArrowRight
                      className={styles.expansionArrow}
                      size={14}
                      aria-hidden="true"
                    />
                    <span>
                      <small>NEXT PLATFORM</small>
                      <strong>JamboBridge Global</strong>
                      <em>China + India</em>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <span className={styles.visualAccent} aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className={styles.trustStrip} aria-label="Merchant platform tools">
        <div className={`${styles.container} ${styles.trustItems}`}>
          {trustItems.map((item) => (
            <div className={styles.trustItem} key={item}>
              <span className={styles.trustCheck} aria-hidden="true">✓</span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.statsSection} aria-labelledby="merchant-tools-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>YOUR DAY-TO-DAY MERCHANT TOOLS</p>
            <h2 id="merchant-tools-title">Manage the essentials in one place.</h2>
          </div>
          <div className={styles.capabilitiesGrid}>
            {supplierCapabilities.map((capability) => (
              <article className={styles.capabilityCard} key={capability.title}>
                <strong>{capability.title}</strong>
                <span>{capability.description}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section} id="why" aria-labelledby="benefits-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>BUILT AROUND YOUR BUSINESS</p>
            <h2 id="benefits-title">Why merchants choose JamboBridge</h2>
            <p>
              Practical tools and better connections to help your business
              discover opportunities and keep trade moving.
            </p>
          </div>
          <div className={styles.benefitGrid}>
            {benefits.map((benefit, index) => (
              <article className={styles.benefitCard} key={benefit.title}>
                <span className={styles.iconTile}>
                  <Icon icon={benefit.icon} size={22} />
                </span>
                <span className={styles.cardIndex}>0{index + 1}</span>
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
                <span className={styles.cardRule} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className={styles.workflowSection}
        id="workflow"
        aria-labelledby="workflow-title"
      >
        <div className={styles.container}>
          <div className={`${styles.sectionIntro} ${styles.centered}`}>
            <p className={styles.eyebrow}>FROM REQUEST TO FULFILLMENT</p>
            <h2 id="workflow-title">A clearer path from RFQ to order.</h2>
            <p>
              Keep buyers and merchants moving through a straightforward
              procurement workflow.
            </p>
          </div>
          <ol className={styles.workflowGrid}>
            {workflow.map((step, index) => (
              <li className={styles.workflowStep} key={step.title}>
                <span className={styles.stepMarker}>
                  <Icon icon={step.icon} size={19} />
                </span>
                <span className={styles.stepNumber}>STEP 0{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.section} id="features" aria-labelledby="features-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>YOUR BUSINESS, CONNECTED</p>
            <h2 id="features-title">Tools that keep trade moving.</h2>
          </div>
          <div className={styles.featureGrid}>
            {platformFeatures.map((feature) => (
              <article className={styles.featureCard} key={feature.index}>
                <div className={styles.featureTop}>
                  <span className={styles.iconTile}>
                    <Icon icon={feature.icon} size={21} />
                  </span>
                  <span className={styles.cardIndex}>{feature.index}</span>
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <Link href="/signup" aria-label={`Explore ${feature.title}`}>
                  Explore the platform <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.comparisonSection} aria-labelledby="comparison-title">
        <div className={styles.container}>
          <div className={`${styles.sectionIntro} ${styles.centered}`}>
            <p className={styles.eyebrow}>A MORE ORGANIZED WAY TO TRADE</p>
            <h2 id="comparison-title">Move merchant work beyond scattered follow-ups.</h2>
            <p>
              JamboBridge Turkey brings key steps of buyer requests and merchant
              responses into a shared digital workflow.
            </p>
          </div>
          <div className={styles.comparisonTable} role="table" aria-label="Traditional trade compared with JamboBridge Turkey">
            <div className={`${styles.comparisonRow} ${styles.comparisonHeader}`} role="row">
              <span role="columnheader">Trade activity</span>
              <span role="columnheader">Traditional process</span>
              <span role="columnheader">With JamboBridge Turkey</span>
            </div>
            {tradeComparison.map((item) => (
              <div className={styles.comparisonRow} role="row" key={item.area}>
                <strong role="rowheader">{item.area}</strong>
                <span role="cell">{item.traditional}</span>
                <span role="cell">{item.jamboBridge}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className={styles.finalCta}
        id="contact"
        aria-labelledby="final-cta-title"
      >
        <div className={styles.container}>
          <div className={styles.ctaCard}>
            <div className={styles.ctaCopy}>
              <p className={styles.eyebrowLight}>GROW YOUR MERCHANT BUSINESS</p>
              <h2 id="final-cta-title">
                Ready to reach buyers across East Africa and Türkiye?
              </h2>
              <p>
                Join JamboBridge Turkey to showcase your products and manage
                buyer requests, quotations, and orders. JamboBridge Global is
                planned as our next platform for markets such as China and
                India.
              </p>
            </div>
            <div className={styles.ctaActions}>
              <Link className={styles.ctaPrimary} href="/signup">
                Become a Merchant <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a className={styles.ctaSecondary} href="#features">
                Explore the Platform
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerGrid}`}>
          <div className={styles.footerBrand}>
            <BrandMark compact />
            <p>
              Connecting East African businesses and helping good trade move
              beyond borders.
            </p>
          </div>
          <nav aria-label="About JamboBridge">
            <strong>About</strong>
            <a href="/home#why">Why JamboBridge</a>
            <a href="/home#workflow">How it works</a>
          </nav>
          <nav aria-label="Solutions">
            <strong>Solutions</strong>
            <a href="/home#features">Merchant platform</a>
            <a href="/home#workflow">RFQ workflow</a>
          </nav>
          <nav aria-label="Merchant resources">
            <strong>Merchant resources</strong>
            <Link href="/signup">Create an account</Link>
            <Link href="/signin">Merchant sign in</Link>
          </nav>
          <nav aria-label="Support">
            <strong>Support</strong>
            <a href="/home#contact">Contact the team</a>
            <a href="/home#workflow">Getting started</a>
          </nav>
        </div>
        <div className={`${styles.container} ${styles.footerBottom}`}>
          <span>© {new Date().getFullYear()} JamboBridge. All rights reserved.</span>
          <span>Built for East Africa &amp; beyond.</span>
        </div>
      </footer>
    </main>
  );
}
