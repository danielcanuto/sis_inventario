"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Chama a rota de geração do Crachá (JWT) do Django
      const response = await api.post('api/token/', {
        username: username,
        password: password
      });

      // Salva o Token no navegador
      localStorage.setItem('access_token', response.data.access);
      localStorage.setItem('refresh_token', response.data.refresh);

      // Redireciona para a área segura
      router.push('/inventory');
      
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const apiError = err as { response?: { status?: number } };
        if (apiError.response?.status === 401) {
          setError("Credenciais inválidas. Verifique seu usuário e senha.");
          return;
        }
      }
      setError("Não foi possível conectar ao servidor. Verifique a sua conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center p-4 transition-colors duration-200">
      
      {/* Botão de retorno discreto para consulta pública */}
      <div className="absolute top-4 left-4">
        <Button 
          variant="ghost" 
          onClick={() => router.push('/')}
          className="text-xs text-muted-foreground font-semibold hover:text-foreground"
        >
          ← Voltar à Consulta Pública
        </Button>
      </div>

      <Card className="w-full max-w-md shadow-lg border border-border/80 bg-card hover:border-primary/20 transition-all duration-300">
        <CardHeader className="space-y-2 text-center pb-4">
          <div className="mx-auto w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-extrabold text-xl shadow-sm mb-2">
            C
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
            Acesso Restrito
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground max-w-xs mx-auto">
            Insira suas credenciais corporativas para acessar o painel de catalogação.
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            
            {error && (
              <div className="bg-destructive/10 text-destructive text-xs p-3 rounded-md border border-destructive/20 font-semibold animate-in slide-in-from-top-1 duration-200">
                {error}
              </div>
            )}

            {/* Campo Usuário */}
            <div className="space-y-1.5">
              <Label htmlFor="username-input">Usuário</Label>
              <Input 
                id="username-input"
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nome de usuário..."
                required
                className="bg-background/50"
              />
            </div>

            {/* Campo Senha */}
            <div className="space-y-1.5">
              <Label htmlFor="password-input">Senha</Label>
              <Input 
                id="password-input"
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha..."
                required
                className="bg-background/50"
              />
            </div>
          </CardContent>
          <CardFooter className="pt-2 pb-6">
            <Button 
              type="submit" 
              className="w-full bg-primary text-primary-foreground font-semibold py-2 hover:scale-[1.01] active:scale-[0.99] transition-transform" 
              disabled={loading}
            >
              {loading ? "Autenticando..." : "Entrar no Sistema"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </main>
  );
}
