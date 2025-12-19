import { Link } from "react-router-dom";
import { useAppContext } from "../contexts/useAppContext";
import notFoundImg from "/not-found-img.png";
import { useTranslation } from "react-i18next";

const NotFoundPage = () => {
  const { theme } = useAppContext();
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language === "ar";

  return (
    <div
      className={`min-h-screen flex flex-col justify-center items-center pt-[9em]  ${
        theme === "dark" ? "bg-dark-gray" : ""
      }`}
    >
      <div className="w-full lg:w-[50%]">
        <img
          src={notFoundImg}
          alt="a girl sitting on a desk"
          className="m-auto"
        />
      </div>

      <div className="text-center mt-[3em] px-[1.5em]">
        <h2
          className={`text-[2em] md:text-[3em] font-semibold ${
            theme === "dark" ? "text-white" : "text-black"
          }`}
        >
          {t("not_found_title")}
        </h2>
        <p
          className={`${theme === "dark" ? "text-white" : "text-black"} ${
            isArabic ? "text-2xl" : ""
          }`}
        >
          {t("not_found_subtitle")}
        </p>
        <Link
          to="/"
          className={`inline-block px-8 py-3 ${
            theme === "light"
              ? "border-2 border-dark-gray text-black"
              : "text-black bg-white"
          } mt-[2em] rounded-md hover:bg-black 
            hover:text-white hover:border hover:border-white transition-colors duration-200`}
        >
          {t("not_found_btn")}
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
