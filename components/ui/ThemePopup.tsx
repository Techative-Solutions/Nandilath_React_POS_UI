
import React, { useEffect } from "react";

export type PopupType = "success" | "error" | "warning" | "info";

interface ThemePopupProps {
    open: boolean;
    message: string;
    title?: string;
    type?: PopupType;
    onClose: () => void;
    showConfirm?: boolean;
    showCancel?: boolean;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
}

const icons: Record<PopupType, string> = {
    success: "✓",
    error: "✕",
    warning: "!",
    info: "i",
};

const ThemePopup: React.FC<ThemePopupProps> = ({
    open,
    message,
    title,
    type = "info",
    onClose,
    showConfirm = true,
    showCancel = false,
    confirmText = "OK",
    cancelText = "Cancel",
    onConfirm,
}) => {

    useEffect(() => {
        if (!open) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onClose();
            }

            if (e.key === "Enter") {
                e.preventDefault();
                (showConfirm ? onConfirm ?? onClose : onClose)();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [open, onClose, onConfirm, showConfirm]);

    if (!open) return null;

    const titles: Record<PopupType, string> = {
        success: "Success",
        error: "Error",
        warning: "Warning",
        info: "Information",
    };

    return (
        <>
            <style>{`
                .theme-popup-overlay {
                    position: fixed;
                    inset: 0;
                    z-index: 9999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 16px;
                    background: rgba(0, 0, 0, 0.45);
                    backdrop-filter: blur(5px);
                    animation: themePopupFade 0.2s ease;
                }

                .theme-popup-card {
                    width: 100%;
                    max-width: 440px;
                    padding: 30px;
                    border-radius: 18px;
                    background: var(--popup-color, #2563eb);
                    color: white;
                    text-align: center;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.25);
                    animation: themePopupSlide 0.3s ease;
                }

                .theme-popup-icon {
                    width: 65px;
                    height: 65px;
                    margin: 0 auto 15px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 2px solid rgba(255,255,255,0.8);
                    border-radius: 50%;
                    font-size: 35px;
                    font-weight: 700;
                }

                .theme-popup-title {
                    font-size: 23px;
                    font-weight: 700;
                    margin: 0 0 10px;
                }

                .theme-popup-message {
                    font-size: 16px;
                    line-height: 1.6;
                    white-space: pre-line;
                    margin: 0 0 25px;
                }

                .theme-popup-actions {
                    display: flex;
                    justify-content: center;
                    gap: 12px;
                }

                .theme-popup-actions button {
                    min-width: 100px;
                    padding: 10px 20px;
                    border-radius: 8px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    border: none;
                }

                .theme-popup-confirm {
                    background: white;
                    color: var(--popup-color);
                }

                .theme-popup-confirm:hover {
                    background: #e5e7eb;
                }

                .theme-popup-cancel {
                    background: rgba(255,255,255,0.2);
                    color: white;
                    border: 1px solid rgba(255,255,255,0.6) !important;
                }

                .theme-popup-cancel:hover {
                    background: rgba(255,255,255,0.3);
                }

                .theme-popup-success {
                    --popup-color: #15803d;
                }

                .theme-popup-error {
                    --popup-color: #dc2626;
                }

                .theme-popup-warning {
                    --popup-color: #d97706;
                }

                .theme-popup-info {
                    --popup-color: #2563eb;
                }

                @keyframes themePopupFade {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                @keyframes themePopupSlide {
                    from {
                        opacity: 0;
                        transform: translateY(20px) scale(0.96);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                @media (max-width: 480px) {
                    .theme-popup-card {
                        padding: 24px 18px;
                    }

                    .theme-popup-title {
                        font-size: 20px;
                    }

                    .theme-popup-message {
                        font-size: 14px;
                    }
                }
            `}</style>

            <div className="theme-popup-overlay">
                <div
                    className={`theme-popup-card theme-popup-${type}`}
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="theme-popup-title"
                    aria-describedby="theme-popup-message"
                >

                    <div className="theme-popup-icon">
                        {icons[type]}
                    </div>

                    <h2
                        id="theme-popup-title"
                        className="theme-popup-title"
                    >
                        {title || titles[type]}
                    </h2>

                    <p
                        id="theme-popup-message"
                        className="theme-popup-message"
                    >
                        {message}
                    </p>

                    <div className="theme-popup-actions">

                        {showCancel && (
                            <button
                                type="button"
                                className="theme-popup-cancel"
                                onClick={onClose}
                            >
                                {cancelText}
                            </button>
                        )}

                        {showConfirm && (
                            <button
                                type="button"
                                className="theme-popup-confirm"
                                onClick={onConfirm ?? onClose}
                                autoFocus
                            >
                                {confirmText}
                            </button>
                        )}

                    </div>
                </div>
            </div>
        </>
    );
};

export default ThemePopup;
