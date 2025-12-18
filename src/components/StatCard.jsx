import { Card } from "@/components/ui/card";
import { useAppContext } from "@/contexts/useAppContext";

const StatCard = ({
  title,
  value,
  change,
  isPositive,
  icon,
  bgColor,
  iconColor,
  textColor,
}) => {
  const { theme } = useAppContext();
  const Icon = icon;
  const titleClass = textColor ? textColor : "text-muted-foreground";
  const valueClass = textColor ? textColor : "text-foreground";
  const changeClass = textColor ? textColor : (isPositive ? "text-success text-emerald-600" : "text-destructive text-red-600");

  return (
    <Card className={`p-6 ${theme === "dark" ? "border border-slate-500" : ""}`}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className={`text-sm ${titleClass} mb-1`}>{title}</p>
          <h3 className={`text-2xl font-bold ${valueClass}`}>{value}</h3>
        </div>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${bgColor}`}
        >
          <Icon className={`h-6 w-6 ${iconColor}`} />
        </div>
      </div>
      {change && (
        <p className={`text-sm ${changeClass}`}>
          {change}
        </p>
      )}
    </Card>
  );
};

export default StatCard;
