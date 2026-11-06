"use client";

import { useState } from "react";
import { Alert, Button, Form, Input } from "antd";
import { HttpError } from "@/lib/http";
import type { LoginRequest } from "@/types/auth";
import { useAuth } from "../hooks/use-auth";

export function LoginForm() {
  const { signIn, isSubmitting } = useAuth();
  const [form] = Form.useForm<LoginRequest>();
  const [error, setError] = useState("");

  async function handleFinish(values: LoginRequest) {
    if (isSubmitting) return;
    setError("");

    try {
      await signIn({
        username: values.username.trim(),
        password: values.password,
      });
    } catch (error) {
      if (error instanceof HttpError && error.fieldErrors) {
        form.setFields(
          (["username", "password"] as const).map((name) => ({
            name,
            errors: error.fieldErrors?.[name] ? [error.fieldErrors[name]] : [],
          })),
        );
      }
      // 请求错误由全局 Message 提示，字段错误仍在输入框下方展示。
      if (!(error instanceof HttpError)) {
        setError(error instanceof Error ? error.message : "登录失败，请稍后重试");
      }
    }
  }

  return (
    <Form<LoginRequest>
      form={form}
      className={"shareme-auth-form"}
      name="auth-login"
      layout="vertical"
      requiredMark={false}
      disabled={isSubmitting}
      preserve={false}
      clearOnDestroy
      onFinish={handleFinish}
      onValuesChange={() => setError("")}
      scrollToFirstError={{ focus: true }}
    >
      <Form.Item
        label="账号"
        name="username"
        rules={[
          { required: true, whitespace: true, message: "请输入用户名" },
          { max: 32, message: "用户名不能超过 32 个字符" },
        ]}
      >
        <Input
          variant="filled"
          autoComplete="username"
          maxLength={32}
          placeholder="请输入账号"
        />
      </Form.Item>
      <Form.Item
        label="密码"
        name="password"
        rules={[{ required: true, whitespace: true, message: "请输入密码" }]}
      >
        <Input.Password
          variant="filled"
          autoComplete="current-password"
          placeholder="请输入密码"
        />
      </Form.Item>
      {error && (
        <Form.Item>
          <Alert type="error" title={error} showIcon role="alert" />
        </Form.Item>
      )}
      <Button
        type="primary"
        className={"shareme-auth-submit"}
        autoInsertSpace={false}
        htmlType="submit"
        block
        loading={isSubmitting}
        disabled={isSubmitting}
      >
        {isSubmitting ? "登录中…" : "登录"}
      </Button>
    </Form>
  );
}
