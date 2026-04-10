import Link from "next/link";

interface Property {
  id: string;
  name: string;
  description: string | null;
  _count: {
    knowledge: number;
    conversations: number;
  };
}

interface PropertyCardProps {
  property: Property;
}

export default function PropertyCard({ property }: PropertyCardProps) {
  const knowledgePercent = Math.min(property._count.knowledge * 10, 100);

  return (
    <Link href={`/dashboard/property/${property.id}`} className="property-card">
      {/* Image placeholder */}
      <div className="property-card-image">
        <svg className="property-card-placeholder-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
        </svg>

        {/* Status badge */}
        <div className="property-card-badge">
          <span className={`badge ${property._count.knowledge > 0 ? "badge-success" : "badge-secondary"}`}>
            {property._count.knowledge > 0 ? "Active" : "Setup"}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="property-card-content">
        <div className="property-card-header">
          <h3 className="property-card-title">{property.name}</h3>
          {property.description && (
            <p className="property-card-description">{property.description}</p>
          )}
        </div>

        {/* Stats */}
        <div className="property-card-stats">
          <div className="property-card-stat">
            <span className="property-card-stat-value">{knowledgePercent}%</span>
            <span className="property-card-stat-label">Knowledge</span>
          </div>
          <div className="property-card-stat">
            <span className="property-card-stat-value">{property._count.conversations}</span>
            <span className="property-card-stat-label">Chats</span>
          </div>
          <div className="property-card-stat">
            <span className="property-card-stat-value">{property._count.knowledge}</span>
            <span className="property-card-stat-label">Q&A</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
