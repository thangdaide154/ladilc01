/**
 * ===================================================================
 * GOOGLE APPS SCRIPT - ĐỔ ĐƠN ROWANTO GLIDEMOTION LC01 VỀ GOOGLE SHEET
 * Spreadsheet ID: 18jrRLYGmE1sjCf634iYyrXo8EUnX0H4eNHaIqzUd6hg
 * Tự động tạo/ghi vào Tab "Thangnq-lc01" với đúng 7 cột:
 * Thời Gian Đặt | Họ Và Tên | Số Điện Thoại | Địa Chỉ Nhận Hàng | Sản Phẩm & Giá | Ghi Chú | IP đơn hàng
 * ===================================================================
 */

var SPREADSHEET_ID = "18jrRLYGmE1sjCf634iYyrXo8EUnX0H4eNHaIqzUd6hg";
var TARGET_SHEET_NAME = "Thangnq-lc01";
var TELEGRAM_BOT_TOKEN = ""; // Để trống vì index.html đã bắn Telegram trực tiếp 0.1s (tránh báo 2 lần)
var TELEGRAM_CHAT_ID = "";

function doPost(e) {
  return processOrder(e);
}

function doGet(e) {
  return processOrder(e);
}

function processOrder(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(15000);

  try {
    var ss = SPREADSHEET_ID
      ? SpreadsheetApp.openById(SPREADSHEET_ID)
      : SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(TARGET_SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(TARGET_SHEET_NAME);
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Thời Gian Đặt",
        "Họ Và Tên",
        "Số Điện Thoại",
        "Địa Chỉ Nhận Hàng",
        "Sản Phẩm & Giá",
        "Ghi Chú",
        "IP đơn hàng"
      ]);
      sheet.getRange(1, 1, 1, 7).setFontWeight("bold").setBackground("#ffedd5");
      sheet.setFrozenRows(1);
    }

    var p = (e && e.parameter) ? e.parameter : {};
    if ((!p.name || !p.phone) && e && e.postData && e.postData.contents) {
      try {
        p = JSON.parse(e.postData.contents);
      } catch (err) {
        var parts = e.postData.contents.split("&");
        for (var i = 0; i < parts.length; i++) {
          var pair = parts[i].split("=");
          if (pair.length === 2) {
            p[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1].replace(/\+/g, " "));
          }
        }
      }
    }

    var time = p.time || Utilities.formatDate(new Date(), "GMT+7", "dd/MM/yyyy HH:mm:ss");
    var name = p.name || "Khách đặt hàng";
    var phone = p.phone ? ("'" + p.phone) : "Chưa có SĐT";
    var address = p.address || "";
    var product = p.product || "";
    var note = p.note || "";
    var ip = p.ip || "Không xác định";

    sheet.appendRow([time, name, phone, address, product, note, ip]);
    sheet.getRange(sheet.getLastRow(), 6).setWrap(true);

    if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
      sendTelegramNotification({
        time: time,
        name: name,
        phone: phone,
        address: address,
        product: product,
        note: note,
        ip: ip
      });
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "Đã lưu đơn vào sheet " + TARGET_SHEET_NAME
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function sendTelegramNotification(order) {
  try {
    var token = String(TELEGRAM_BOT_TOKEN || "").trim();
    var chatId = String(TELEGRAM_CHAT_ID || "").trim();
    if (!token || !chatId) return;

    var rawPhone = String(order.phone || "").replace(/'/g, "");
    var textMessage = "🔔 <b>BÁO ĐƠN ROWANTO LC01 MỚI!</b>\n" +
                      "━━━━━━━━━━━━━━━━━━━━\n" +
                      "👤 <b>Khách hàng:</b> " + escapeHtml(order.name) + "\n" +
                      "📞 <b>Số điện thoại:</b> " + escapeHtml(rawPhone) + "\n" +
                      "📦 <b>Sản phẩm:</b> " + escapeHtml(order.product) + "\n" +
                      "🏠 <b>Địa chỉ:</b> " + escapeHtml(order.address || "Chưa cung cấp") + "\n" +
                      "📝 <b>Ghi chú:</b> " + escapeHtml(order.note || "Không có") + "\n" +
                      "🌐 <b>IP đơn hàng:</b> " + escapeHtml(order.ip) + "\n" +
                      "⏰ <b>Thời gian đặt:</b> " + escapeHtml(order.time) + "\n" +
                      "━━━━━━━━━━━━━━━━━━━━\n" +
                      "⚡ <i>Hãy gọi xác nhận &amp; chốt đơn ngay!</i>";

    UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({
        chat_id: chatId,
        text: textMessage,
        parse_mode: "HTML"
      }),
      muteHttpExceptions: true
    });
  } catch (err) {
    Logger.log("Lỗi gửi Telegram: " + err);
  }
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
