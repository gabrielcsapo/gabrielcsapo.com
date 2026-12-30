import { Link, useLocation, useNavigate } from "react-router-dom";

// From the blog, this goes back to the same spot in the list, not to its top.
export default function BackToBlog(props) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const goBack = (event) => {
    if (!state?.fromList || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    navigate(-1);
  };
  return <Link {...props} to="/posts" onClick={goBack} />;
}
