"use client";

import { Alert, Button, ConfigProvider, Modal } from "antd";
import { authTheme } from "@/config/auth-theme";
import { useAuth } from "../hooks/use-auth";
import { LoginForm } from "./login-form";
import { RegisterForm } from "./register-form";
import "./auth.css";

export function AuthModal() {
  const { mode, notice, isSubmitting, openAuth, closeAuth } = useAuth();
  const isRegister = mode === "register";

  return (
    <ConfigProvider theme={authTheme}>
      <Modal
        title={isRegister ? "注册账号" : "用户登录"}
        open={mode !== null}
        onCancel={closeAuth}
        footer={null}
        centered
        width={400}
        destroyOnHidden
        rootClassName={"shareme-auth-root"}
        classNames={{
          container: `shareme-auth-container ${isRegister ? "shareme-auth-register" : "shareme-auth-login"}`,
          header: "shareme-auth-header",
          title: "shareme-auth-title",
          body: "shareme-auth-body",
          close: "shareme-auth-close",
        }}
        closable={{ disabled: isSubmitting, "aria-label": "关闭认证弹窗" }}
        keyboard={!isSubmitting}
        mask={{ closable: !isSubmitting }}
        focusable={{ trap: true, focusTriggerAfterClose: true }}
      >
        {mode !== null && (
          <>
            {notice && (
              <Alert
                className={"shareme-auth-notice"}
                type="success"
                title={notice}
                showIcon
                role="status"
              />
            )}
            {isRegister ? <RegisterForm /> : <LoginForm />}
            <div className={"shareme-auth-switch"}>
              <Button
                type="link"
                className={"shareme-auth-switchButton"}
                disabled={isSubmitting}
                onClick={() => openAuth(isRegister ? "login" : "register")}
              >
                {isRegister ? "已有账号？返回登录" : "注册账号"}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </ConfigProvider>
  );
}
