export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-xl font-bold">C</div>
          <p className="text-xl font-semibold tracking-tight">Cloud.ru Manus</p>
          <p className="mt-1 text-sm text-muted-foreground">Рабочее пространство AI-агента</p>
        </div>
        {children}
      </div>
    </div>
  );
}
