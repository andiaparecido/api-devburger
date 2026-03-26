import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import type { FastifyReply, FastifyRequest } from "fastify";
import prisma from "../../config/prisma";
import type { GetHistoricalTransactionsSummaryQuery } from "../../schemas/transaction.schema";
import "dayjs/locale/pt-br";

dayjs.locale("pt-br");
dayjs.extend(utc);

export const getHistoricalTransactions = async (
  request: FastifyRequest<{ Querystring: GetHistoricalTransactionsSummaryQuery }>,
  reply: FastifyReply,
): Promise<void> => {
  const userId = request.userId;

  if (!userId) {
    return reply.status(401).send({ error: "Usuario não autenticado" });
  }

  const { month, year, months = 6 } = request.query;

  const baseDate = new Date(year, month - 1, 1);

  const startDate = dayjs
    .utc(baseDate)
    .subtract(months - 1, "month")
    .startOf("month")
    .toDate();

  const endDate = dayjs.utc(baseDate).endOf("month").toDate();

  try {
    console.log("TODAS:", await prisma.transaction.findMany());

    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        amount: true,
        type: true,
        date: true,
      },
    });

    const monthlyData = Array.from({ length: months }, (_, i) => {
      const date = dayjs.utc(baseDate).subtract(months - 1 - i, "month");

      return {
        key: date.format("YYYY-MM"),
        name: date.format("MMM/YYYY"),
        income: 0,
        expenses: 0,
      };
    });

    console.log("TRANSACTIONS:", transactions);

    transactions.forEach((transaction) => {
      const monthKey = dayjs.utc(transaction.date).format("YYYY-MM");

      const monthData = monthlyData.find((m) => m.key === monthKey);

      if (monthData) {
        if (transaction.type === "income") {
          monthData.income += transaction.amount;
        } else {
          monthData.expenses += transaction.amount;
        }
      }
    });

    reply.send({ history: monthlyData });
  } catch (error) {}
};
