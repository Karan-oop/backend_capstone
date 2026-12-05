import { Link } from 'react-router-dom';

export default function NotFound({ message = 'The page you’re looking for doesn’t exist or has moved.' }) {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-display text-[9rem] font-extrabold leading-none text-accent sm:text-[12rem]">404</p>
      <h1 className="mt-2 text-3xl font-extrabold uppercase">Lost in the aisles</h1>
      <p className="mt-2 max-w-md text-muted">{message}</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-primary">Go home</Link>
        <Link to="/shop" className="btn-outline">Browse shop</Link>
      </div>
    </div>
  );
}
