"use client";

import { useState } from "react";
import { Alert, Button, Form, Input } from "antd";
import { HttpError } from "@/lib/http";
import { useAuth } from "../hooks/use-auth";

interface RegisterValues {
  username: string;
  email: string;
  nickname: string;
  password: string;
  confirmPassword: string;
}

export function RegisterForm() {
  const { signUp, isSubmitting } = useAuth();
  const [form] = Form.useForm<RegisterValues>();
  const [error, setError] = useState("");

  async function handleFinish(values: RegisterValues) {
    if (isSubmitting) return;
    setError("");

    try {
      await signUp({
        username: values.username.trim(),
        email: values.email.trim(),
        nickname: values.nickname.trim(),
        password: values.password,
      });
    } catch (error) {
      if (error instanceof HttpError && error.fieldErrors) {
        form.setFields(
          (["username", "email", "nickname", "password"] as const).map(
            (name) => ({
              name,
              errors: error.fieldErrors?.[name]
                ? [error.fieldErrors[name]]
                : [],
            }),
          ),
        );
      }
      // 请求错误由全局 Message 提示，字段错误仍在输入框下方展示。
      if (!(error instanceof HttpError)) {
        setError(error instanceof Error ? error.message : "注册失败，请稍后重试");
      }
    }
  }

  return (
    <Form<RegisterValues>
      form={form}
      className={"shareme-auth-form"}
      name="auth-register"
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
        label="用户名"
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
          placeholder="请输入用户名"
        />
      </Form.Item>
      <Form.Item
        label="邮箱"
        name="email"
        rules={[
          { required: true, whitespace: true, message: "请输入邮箱" },
          {
            type: "email",
            transform: (value: string) => value?.trim(),
            message: "请输入有效的邮箱地址",
          },
          { max: 254, message: "邮箱不能超过 254 个字符" },
        ]}
      >
        <Input
          variant="filled"
          autoComplete="email"
          maxLength={254}
          placeholder="请输入邮箱"
        />
      </Form.Item>
      <Form.Item
        label="昵称"
        name="nickname"
        rules={[
          { required: true, whitespace: true, message: "请输入昵称" },
          { max: 50, message: "昵称不能超过 50 个字符" },
        ]}
      >
        <Input
          variant="filled"
          autoComplete="nickname"
          maxLength={50}
          placeholder="请输入昵称"
        />
      </Form.Item>
      <Form.Item
        label="密码"
        name="password"
        rules={[{ required: true, whitespace: true, message: "请输入密码" }]}
      >
        <Input.Password
          variant="filled"
          autoComplete="new-password"
          placeholder="请输入密码"
        />
      </Form.Item>
      <Form.Item
        label="确认密码"
        name="confirmPassword"
        dependencies={["password"]}
        rules={[
          { required: true, message: "请再次输入密码" },
          ({ getFieldValue }) => ({
            validator(_, value: string | undefined) {
              if (!value || getFieldValue("password") === value)
                return Promise.resolve();
              return Promise.reject(new Error("两次输入的密码不一致"));
            },
          }),
        ]}
      >
        <Input.Password
          variant="filled"
          autoComplete="new-password"
          placeholder="请再次输入密码"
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
        {isSubmitting ? "注册中…" : "创建账号"}
      </Button>
    </Form>
  );
}
