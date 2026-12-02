import { useEffect } from "react";

interface PageHeaderProps {
  title: string;
}

const APP_TITLE = "Belot score";

export const PageHeader = ({ title }: PageHeaderProps) => {
  useEffect(() => {
    document.title = `${title} | ${APP_TITLE}`;
    return () => {
      document.title = APP_TITLE;
    };
  }, [title]);

  return <h1 className="absolute top-5 text-4xl font-normal">{title}</h1>;
};
