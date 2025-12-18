import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const ActionCard = ({ titleKey, descriptionKey, buttonTextKey, icon, bgColor, onAction }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const Icon = icon;

  const handleClick = () => {
    // Handle different actions based on the button text key
    if (buttonTextKey === 'startUpload') {
      navigate('/receipts');
    } else if (buttonTextKey === 'exportNow') {
      navigate('/export');
    } else if (onAction) {
      // For custom actions like opening insights dialog
      onAction();
    }
  };

  return (
    <Card className={`${bgColor} border-0 p-8 text-white rounded-2xl hover:scale-105 transition-transform duration-300`}>
      <div className="flex flex-col h-full">
        <div className="bg-white/20 w-fit p-3 rounded-xl mb-6 backdrop-blur-sm">
          <Icon className="h-8 w-8 text-white" />
        </div>
        
        <h3 className="text-xl font-bold mb-2">{t(titleKey)}</h3>
        <p className="text-sm text-white/90 mb-6 flex-1">{t(descriptionKey)}</p>

        <Button 
          onClick={handleClick}
          variant="secondary"
          className="bg-white/20 hover:bg-white/30 text-white border-0 w-full font-semibold"
        >
          {t(buttonTextKey)}
        </Button>
      </div>
    </Card>
  );
};

export default ActionCard;
