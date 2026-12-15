import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function findAccountByOwner(adminClient: any, ownerId: string) {
  const byUserId = await adminClient
    .from("accounts")
    .select("*")
    .eq("user_id", ownerId)
    .maybeSingle();

  if (byUserId.data) {
    return { account: byUserId.data, keyColumn: "user_id", error: null };
  }

  const byId = await adminClient
    .from("accounts")
    .select("*")
    .eq("id", ownerId)
    .maybeSingle();

  if (byId.data) {
    return { account: byId.data, keyColumn: "id", error: null };
  }

  return {
    account: null,
    keyColumn: "user_id",
    error: byUserId.error || byId.error,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: "Missing authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!serviceRoleKey) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Server configuration error: missing service role key",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser();

    if (userErr || !user) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized session" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const body = await req.json();

    const {
      action,
      newPin,
      transferType,
      recipientUserId,
      recipientAccountNumber,
      recipientName,
      beneficiaryName,
      bankName,
      swiftBic,
      destinationCountry,
      amount,
      description,
      note,
      authMethod,
      pin,
      passkeyVerified,
    } = body;

    let { data: senderProfile, error: profErr } = await adminClient
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (!senderProfile && !profErr) {
      const fallbackByUserId = await adminClient
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      senderProfile = fallbackByUserId.data;
      profErr = fallbackByUserId.error;
    }

    if (!senderProfile && !profErr) {
      const { data: createdProfile, error: createErr } = await adminClient
        .from("profiles")
        .insert({
          id: user.id,
          full_name:
            user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "Mexus Member",
        })
        .select("*")
        .single();

      if (!createErr && createdProfile) {
        senderProfile = createdProfile;
      } else {
        profErr = createErr;
      }
    }

    if (profErr || !senderProfile) {
      return new Response(
        JSON.stringify({
          success: false,
          error: profErr?.message || "Sender profile not found",
        }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const senderProfileId = senderProfile.id || user.id;

    // Set strictly 4-digit Transfer PIN
    if (action === "set_pin") {
      if (!newPin || !/^\d{4}$/.test(String(newPin).trim())) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Transfer PIN must be 4 digits.",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const salt = crypto.randomUUID();
      const pinHash = await hashPin(String(newPin).trim(), salt);

      const { error: updatePinErr } = await adminClient
        .from("profiles")
        .update({
          transfer_pin_hash: pinHash,
          transfer_pin_salt: salt,
        })
        .eq("id", senderProfileId);

      if (updatePinErr) {
        return new Response(
          JSON.stringify({ success: false, error: updatePinErr.message }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      return new Response(
        JSON.stringify({ success: true, hasPin: true }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const {
      account: senderAccount,
      keyColumn: senderAccKeyCol,
      error: accErr,
    } = await findAccountByOwner(adminClient, user.id);

    if (accErr || !senderAccount) {
      return new Response(
        JSON.stringify({ success: false, error: "Sender account not found." }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Block transfers if admin has placed a temporary ban on outgoing transfers
    const isTransferBlocked = Boolean(
      senderProfile.transfer_blocked || senderAccount.transfer_blocked
    );
    if (isTransferBlocked) {
      return new Response(
        JSON.stringify({
          success: false,
          code: "TRANSFER_BLOCKED",
          error:
            "A suspicious activity was recorded in your account. To uplift the temporary ban, contact support.",
        }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid transfer amount." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const normalizedType =
      transferType === "internal"
        ? "internal"
        : transferType === "wire" || transferType === "international"
        ? "wire"
        : "local";

    const senderName =
      senderProfile.full_name?.trim() ||
      user.user_metadata?.full_name?.trim() ||
      user.email?.split("@")[0] ||
      "Mexus Member";

    const currentBalance = Number(senderAccount.balance ?? 0);
    if (numericAmount > currentBalance) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Insufficient account balance.",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const isUnlimited =
      senderProfile.kyc_status === "verified" &&
      senderAccount.max_balance_limit === null;
    const txLimit =
      senderAccount.single_transfer_limit !== null &&
      senderAccount.single_transfer_limit !== undefined
        ? Number(senderAccount.single_transfer_limit)
        : isUnlimited
        ? null
        : 10000;

    if (txLimit !== null && numericAmount > txLimit) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Amount exceeds single transfer limit of $${txLimit.toLocaleString(
            "en-US"
          )}.`,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const hasPin = Boolean(senderProfile.transfer_pin_hash);
    const hasPasskey = Boolean(senderProfile.passkey_enabled);

    if (authMethod === "passkey") {
      if (!hasPasskey || !passkeyVerified) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Passkey is not enabled or verified on this account.",
          }),
          {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    } else {
      if (!hasPin) {
        return new Response(
          JSON.stringify({
            success: false,
            error:
              "Set up your 4-digit Transfer PIN first before authorizing with PIN.",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (!pin || !/^\d{4}$/.test(String(pin).trim())) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Enter a valid 4-digit Transfer PIN.",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const candidateHash = await hashPin(
        String(pin).trim(),
        senderProfile.transfer_pin_salt || ""
      );
      if (candidateHash !== senderProfile.transfer_pin_hash) {
        return new Response(
          JSON.stringify({ success: false, error: "Incorrect Transfer PIN." }),
          {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    }

    let resolvedReceiverId = user.id;
    let resolvedReceiverName =
      String(beneficiaryName ?? recipientName ?? "").trim() ||
      String(bankName ?? "").trim() ||
      "Beneficiary";

    if (normalizedType === "internal") {
      if (!recipientAccountNumber) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Recipient account number required.",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: targetProfile } = await adminClient
        .from("profiles")
        .select("*")
        .eq("account_number", String(recipientAccountNumber).trim())
        .maybeSingle();

      if (!targetProfile) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Invalid internal recipient account.",
          }),
          {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const targetOwnerId = targetProfile.id || targetProfile.user_id;
      if (!targetOwnerId || targetOwnerId === user.id) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Cannot transfer to your own account.",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      resolvedReceiverId = recipientUserId || targetOwnerId;
      resolvedReceiverName =
        targetProfile.full_name?.trim() ||
        String(recipientName ?? "").trim() ||
        "Mexus Member";
    }

    const rawNote = String(description ?? note ?? "").trim();
    const noteText = rawNote || "Cash transfer";
    const senderDescription = `Transfer to "${resolvedReceiverName}"`;

    const txDescription =
      normalizedType === "internal"
        ? ` From: ${senderName} - ${noteText} `
        : normalizedType === "wire"
        ? "Wire Transfer"
        : "Bank Transfer";

    const txStatus = normalizedType === "internal" ? "completed" : "pending";
    const prefix =
      normalizedType === "internal"
        ? "MXS"
        : normalizedType === "wire"
        ? "WIR"
        : "LOC";
    const reference = `${prefix}-${Date.now().toString().slice(-8)}`;

    const nextSenderBalance = Number(
      (currentBalance - numericAmount).toFixed(2)
    );

    const { data: debitedRows, error: debitErr } = await adminClient
      .from("accounts")
      .update({ balance: nextSenderBalance })
      .eq(senderAccKeyCol, user.id)
      .gte("balance", numericAmount)
      .select();

    if (debitErr || !debitedRows || debitedRows.length === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          error:
            debitErr?.message ||
            "insufficient funds or account mismatch.",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let receiverAccKeyCol = "user_id";
    let prevReceiverBalance = 0;
    if (normalizedType === "internal") {
      const {
        account: receiverAccount,
        keyColumn: recvKey,
        error: recvAccErr,
      } = await findAccountByOwner(adminClient, resolvedReceiverId);

      receiverAccKeyCol = recvKey;

      if (recvAccErr || !receiverAccount) {
        await adminClient
          .from("accounts")
          .update({ balance: currentBalance })
          .eq(senderAccKeyCol, user.id);

        return new Response(
          JSON.stringify({
            success: false,
            error: "Recipient account not found.",
          }),
          {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      prevReceiverBalance = Number(receiverAccount.balance ?? 0);
      const nextReceiverBalance = Number(
        (prevReceiverBalance + numericAmount).toFixed(2)
      );

      const { data: creditedRows, error: creditErr } = await adminClient
        .from("accounts")
        .update({ balance: nextReceiverBalance })
        .eq(receiverAccKeyCol, resolvedReceiverId)
        .select();

      if (creditErr || !creditedRows || creditedRows.length === 0) {
        await adminClient
          .from("accounts")
          .update({ balance: currentBalance })
          .eq(senderAccKeyCol, user.id);

        return new Response(
          JSON.stringify({
            success: false,
            error: creditErr?.message || "Unable to credit recipient account.",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    }

    const cleanBeneficiaryName =
      String(beneficiaryName ?? recipientName ?? "").trim() ||
      resolvedReceiverName;
    const cleanBankName =
      String(bankName ?? "").trim() ||
      (normalizedType === "internal" ? "Mexus Bank" : "External Bank");
    const cleanSwiftBic = String(swiftBic ?? "").trim().toUpperCase();
    const cleanCountry = String(destinationCountry ?? "").trim();
    const cleanAccountNum = String(recipientAccountNumber ?? "").trim();

    const transferDetails = {
      transfer_type: normalizedType,
      recipient_name: cleanBeneficiaryName,
      account_number: cleanAccountNum || null,
      bank_name: cleanBankName,
      swift_bic: cleanSwiftBic || null,
      country: cleanCountry || null,
      note: noteText,
      sender_summary: senderDescription,
    };

    const { data: txRecord, error: txErr } = await adminClient
      .from("transactions")
      .insert({
        sender_id: user.id,
        receiver_id: resolvedReceiverId,
        amount: numericAmount,
        type: "transfer",
        status: txStatus,
        reference,
        description: txDescription.slice(0, 80),
        metadata: {
          transfer_details: transferDetails,
        },
      })
      .select()
      .single();

    if (txErr) {
      await adminClient
        .from("accounts")
        .update({ balance: currentBalance })
        .eq(senderAccKeyCol, user.id);

      if (normalizedType === "internal") {
        await adminClient
          .from("accounts")
          .update({ balance: prevReceiverBalance })
          .eq(receiverAccKeyCol, resolvedReceiverId);
      }

      return new Response(
        JSON.stringify({ success: false, error: txErr.message }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          ...txRecord,
          sender_description: senderDescription,
        },
        senderDescription,
        senderBalance: nextSenderBalance,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        error: err instanceof Error ? err.message : "Unexpected server error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});