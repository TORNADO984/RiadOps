CREATE TABLE "IssueRequest" (
    "key" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    CONSTRAINT "IssueRequest_pkey" PRIMARY KEY ("key")
);
CREATE UNIQUE INDEX "IssueRequest_ticketId_key" ON "IssueRequest"("ticketId");
ALTER TABLE "IssueRequest" ADD CONSTRAINT "IssueRequest_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_one_parent" CHECK (num_nonnulls("taskId", "ticketId") = 1);
