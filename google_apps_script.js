/**
 * ===================================================================
 * GOOGLE APPS SCRIPT - TỰ ĐỘNG ĐỔ ĐƠN ROWANTO GLIDEMOTION LC01 VỀ GOOGLE SHEET
 * Tự động tạo Tab "rowanto_lc01" & tạo 7 cột chuẩn:
 * Thời Gian Đặt | Họ Và Tên | Số Điện Thoại | Địa Chỉ Nhận Hàng | Sản Phẩm & Giá | Ghi Chú | Địa Chỉ IP
 * ===================================================================
 */

var TARGET_SHEET_NAME = "rowanto_lc01";
var TELEGRAM_BOT_TOKEN = ""; // Tùy chọn: điền nếu muốn Apps Script bắn dự phòng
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
    var ss = SpreadsheetApp.getActiveSpreadsheet();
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
        "Địa Chỉ IP"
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
