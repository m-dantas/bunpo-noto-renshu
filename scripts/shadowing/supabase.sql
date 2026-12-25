-- Regra de leitura do bucket privado "shadowing" (rodar uma vez no SQL Editor do Supabase).
-- Troque SEU-UID pelo UID do seu usuário (Authentication → Users).
--
-- Por que assim:
--  * o bucket é privado: sem regra, ninguém lê nada (nem logado);
--  * esta regra libera SÓ leitura (select) e SÓ para um usuário: mesmo que alguém crie conta, não lê;
--  * não há regra de insert/update/delete: pelo site ninguém grava nem apaga; só o script de upload,
--    que usa a chave secreta (ela ignora as regras e nunca sai do seu computador).

drop policy if exists "shadowing: leitura só do dono" on storage.objects;

create policy "shadowing: leitura só do dono"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'shadowing'
  and (select auth.uid()) = 'SEU-UID'::uuid
);
