import { Link, Outlet } from 'react-router-dom';

const AuthLayout = () => {
  return (
    <main className="auth-shell">
      <section className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-5">
            <div className="mb-4 text-center">
              <Link className="brand-link" to="/">
                Travel Safety Risk
              </Link>
            </div>
            <Outlet />
          </div>
        </div>
      </section>
    </main>
  );
};

export default AuthLayout;
