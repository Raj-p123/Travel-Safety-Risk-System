const badgeClass = {
  Low: 'text-bg-success',
  Moderate: 'text-bg-warning',
  High: 'text-bg-danger'
};

const RiskBadge = ({ level }) => {
  return (
    <span className={`badge ${badgeClass[level] || 'text-bg-secondary'}`}>
      {level}
    </span>
  );
};

export default RiskBadge;
