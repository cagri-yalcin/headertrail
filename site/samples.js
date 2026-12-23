// Invented messages. Names end in .example and addresses are documentation
// ranges, so nothing here belongs to anyone.

export const SAMPLES = {
  spoofed: `Received: from filter.uni.example (filter.uni.example [10.0.4.12])
 by store.uni.example with LMTP id 7Kq2; Mon, 21 Dec 2026 09:14:52 +0300
Received: from vps-1182.hosting.example (vps-1182.hosting.example [203.0.113.45])
 by filter.uni.example (Postfix) with ESMTP id 4TzR1c
 for <student@uni.example>; Mon, 21 Dec 2026 09:14:49 +0300 (+03)
Authentication-Results: filter.uni.example;
 spf=pass (sender IP is 203.0.113.45) smtp.mailfrom=bounce@hosting.example;
 dkim=none;
 dmarc=fail (p=none) header.from=examplebank.example
Received: from mail.examplebank.example (mail.examplebank.example [198.51.100.10])
 by filter.uni.example with ESMTPS id 1; Mon, 21 Dec 2026 09:14:40 +0300
Authentication-Results: mail.examplebank.example; spf=pass
 smtp.mailfrom=examplebank.example; dkim=pass header.d=examplebank.example;
 dmarc=pass
Return-Path: <bounce@hosting.example>
From: "security@examplebank.example" <notice@examplebank.example>
Reply-To: account-help@examplebank-help.example
To: student@uni.example
Subject: =?UTF-8?B?WW91ciBhY2NvdW50IGlzIHN1c3BlbmRlZCDigJMgYWN0IG5vdw==?=
Date: Mon, 21 Dec 2026 09:14:38 +0300
Message-ID: <20261221061438.8812@vps-1182.hosting.example>
`,

  forged: `Received: from smtp.random.example (unknown [198.51.100.77])
 by mx.company.example with ESMTP id a81; Tue, 22 Dec 2026 11:02:10 +0000
Received: from mx.supplier.example (mx.supplier.example [192.0.2.20])
 by mx.company.example with ESMTPS id b17; Tue, 22 Dec 2026 11:01:55 +0000
Authentication-Results: mx.company.example; spf=pass smtp.mailfrom=supplier.example;
 dkim=pass header.d=supplier.example; dmarc=pass
Return-Path: <accounts@supplier.example>
From: Accounts <accounts@supplier.example>
To: payables@company.example
Subject: New bank details for invoice 2214
Date: Tue, 22 Dec 2026 11:01:50 +0000
Message-ID: <2214@supplier.example>
`,

  newsletter: `Received: by 10.20.3.7 with SMTP id x9; Tue, 22 Dec 2026 07:30:14 +0000
Received: from out-7.mailer.example (out-7.mailer.example [192.0.2.107])
 by mx.inbox.example with ESMTPS id q55
 for <reader@inbox.example>; Tue, 22 Dec 2026 07:30:12 +0000
Authentication-Results: mx.inbox.example;
 dkim=pass header.i=@bookshop.example header.s=k1;
 dkim=pass header.i=@mailer.example header.s=s2;
 spf=pass smtp.mailfrom=bounce-88@mailer.example;
 dmarc=pass (p=REJECT) header.from=bookshop.example
Received: from app.mailer.example (localhost [127.0.0.1])
 by out-7.mailer.example with ESMTP id p02; Tue, 22 Dec 2026 07:30:03 +0000
Return-Path: <bounce-88@mailer.example>
From: The Corner Bookshop <news@bookshop.example>
To: reader@inbox.example
Subject: Seven books for a long weekend
Date: Tue, 22 Dec 2026 07:30:00 +0000
Message-ID: <weekly-88@mailer.example>
`,
};
