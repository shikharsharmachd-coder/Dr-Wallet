import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import { useScrollToHash } from "../hooks/useScrollToHash.js";

/** Navbar + page content + (optional) footer, shared by every page except the loader. */
export default function Layout({ children, footer = true, footerProps = {} }) {
    useScrollToHash();

    return (
        <>
            <Navbar />
            {children}
            {footer && <Footer {...footerProps} />}
        </>
    );
}
