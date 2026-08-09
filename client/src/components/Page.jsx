import { useEffect } from 'react';

const APP_NAME = 'HabituallyEveryday';

function Page({ title, children }) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);

  return <main className="page">{children}</main>;
}

export default Page;
