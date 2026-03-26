import type { FastifyReply, FastifyRequest } from "fastify";
import prisma from "../../config/prisma";
import type { CreateTransactionBody } from "../../schemas/transaction.schema";
import { createTransactionSchema } from "../../schemas/transaction.schema";

const createTransaction = async (
  request: FastifyRequest<{ Body: CreateTransactionBody }>,
  reply: FastifyReply,
): Promise<void> => {
  const userId = request.userId;

  if (!userId) {
    return reply.status(401).send({ error: "Usuario não autenticado" });
  }

  const result = createTransactionSchema.safeParse(request.body);

  if (!result.success) {
    const errorMessage = result.error.issues[0]?.message || "Validação inválida";
    return reply.status(400).send({ error: errorMessage });
  }

  const transaction = result.data;

  try {
    const category = await prisma.category.findFirst({
      where: {
        id: transaction.categoryId,
        type: transaction.type,
      },
    });

    if (!category) {
      return reply.status(400).send({ error: "Categoria invalida" });
    }

    const newTransaction = await prisma.transaction.create({
      data: {
        ...transaction,
        userId,
        date: new Date(transaction.date),
      },

      include: {
        category: true,
      },
    });

    reply.status(201).send(newTransaction);
  } catch (err) {
    request.log.error(err, "Error ao criar transação");
    reply.status(500).send({ error: "Error interno do servidor" });
  }
};

export default createTransaction;
