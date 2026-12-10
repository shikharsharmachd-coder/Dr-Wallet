import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getInitials } from "../utils/storage.js";
import EditProfileModal from "./EditProfileModal.jsx";
import ChangePasswordModal from "./ChangePasswordModal.jsx";

export default function UserMenu() {
    const { logout, getMenuName } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);
    const menuRef = useRef(null);

    // Clicking anywhere outside this menu closes it.
    useEffect(() => {
        if (!open) return;
        const onClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener("click", onClick);
        return () => document.removeEventListener("click", onClick);
    }, [open]);

    const handleLogout = () => {
        setOpen(false);
        showToast("You have been successfully logged out", "info");
        setTimeout(() => {
            logout();
            navigate("/home");
        }, 1200);
    };

    const name = getMenuName();

    return (
        <>
            <div className={`user-menu${open ? " open" : ""}`} ref={menuRef}>
                <button type="button" className="user-avatar-btn" onClick={() => setOpen((o) => !o)}>
                    <span className="avatar-circle">{getInitials(name)}</span>
                    <span className="user-name">{name}</span>
                    <i className="fa-solid fa-chevron-down"></i>
                </button>
                <div className="user-dropdown">
                    <button
                        type="button"
                        className="edit-profile-btn"
                        onClick={() => {
                            setOpen(false);
                            setEditing(true);
                        }}
                    >
                        <i className="fa-solid fa-user-pen"></i> Edit Profile
                    </button>
                    <button
                        type="button"
                        className="edit-profile-btn"
                        onClick={() => {
                            setOpen(false);
                            setChangingPassword(true);
                        }}
                    >
                        <i className="fa-solid fa-key"></i> Change Password
                    </button>
                    <hr />
                    <button type="button" className="logout-btn" onClick={handleLogout}>
                        <i className="fa-solid fa-right-from-bracket"></i> Logout
                    </button>
                </div>
            </div>

            {editing && <EditProfileModal onClose={() => setEditing(false)} />}
            {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}
        </>
    );
}
