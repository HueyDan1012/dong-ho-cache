# dong-ho-cache

Dải nhỏ phía trên ô nhập prompt cho biết bộ nhớ đệm (prompt cache) của phiên chính đang ấm hay đã nguội, và còn bao nhiêu phút.

- Mốc tính: yêu cầu gần nhất của phiên chính (subagent không tính) cộng 1 giờ giữ cache của gói đăng ký.
- Xanh: cache ấm, kèm thanh còn lại. Cam: còn dưới 5 phút, nhắc gửi gì đó để giữ ấm. Xám: đã nguội.
- Bật/tắt: gõ `/dong-ho-cache`. Gỡ hẳn: `/plugin uninstall dong-ho-cache`.

## Cài đặt

Trong một phiên Claude Code:

```
/plugin install dong-ho-cache --marketplace HueyDan1012/dong-ho-cache
```

Hoặc từ shell:

```
claude plugin install dong-ho-cache --marketplace HueyDan1012/dong-ho-cache
```
