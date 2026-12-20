package notification

import "testing"

func TestFormatProductList(t *testing.T) {
	cases := []struct {
		name  string
		names []string
		want  string
	}{
		{"kosong", nil, ""},
		{"satu", []string{"Beras"}, "Beras"},
		{"dua", []string{"Beras", "Kopi Hitam"}, "Beras dan Kopi Hitam"},
		{"tiga", []string{"Beras", "Kopi Hitam", "Telur"}, "Beras, Kopi Hitam, dan 1 lainnya"},
		{"empat", []string{"Beras", "Kopi Hitam", "Telur", "Gula"}, "Beras, Kopi Hitam, dan 2 lainnya"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := formatProductList(c.names); got != c.want {
				t.Errorf("formatProductList(%v) = %q, ingin %q", c.names, got, c.want)
			}
		})
	}
}

func TestBuildStockAlertsKosong(t *testing.T) {
	if alerts := buildStockAlerts(nil, nil); len(alerts) != 0 {
		t.Errorf("stok kosong tidak boleh menghasilkan notifikasi, dapat %v", alerts)
	}
	if alerts := buildStockAlerts([]string{}, []string{}); len(alerts) != 0 {
		t.Errorf("daftar kosong tidak boleh menghasilkan notifikasi, dapat %v", alerts)
	}
}

func TestBuildStockAlertsStokHabis(t *testing.T) {
	alerts := buildStockAlerts([]string{"Beras", "Kopi Hitam", "Telur"}, nil)
	if len(alerts) != 1 {
		t.Fatalf("ingin 1 notifikasi, dapat %d", len(alerts))
	}
	got := alerts[0]
	if got.title != "⛔ Stok Habis" {
		t.Errorf("judul = %q", got.title)
	}
	if got.body != "Stok Beras, Kopi Hitam, dan 1 lainnya habis!" {
		t.Errorf("isi = %q", got.body)
	}
	if got.notifType != "stock_out" {
		t.Errorf("tipe = %q, ingin stock_out", got.notifType)
	}
}

func TestBuildStockAlertsStokMenipis(t *testing.T) {
	alerts := buildStockAlerts(nil, []string{"Gula"})
	if len(alerts) != 1 {
		t.Fatalf("ingin 1 notifikasi, dapat %d", len(alerts))
	}
	got := alerts[0]
	if got.title != "⚠️ Stok Menipis" {
		t.Errorf("judul = %q", got.title)
	}
	if got.body != "Stok Gula hampir habis." {
		t.Errorf("isi = %q", got.body)
	}
	if got.notifType != "stock_low" {
		t.Errorf("tipe = %q, ingin stock_low", got.notifType)
	}
}

func TestBuildStockAlertsHanyaStokHabisDanMenipis(t *testing.T) {
	alerts := buildStockAlerts([]string{"Beras"}, []string{"Gula", "Teh"})
	if len(alerts) != 2 {
		t.Fatalf("ingin 2 notifikasi, dapat %d", len(alerts))
	}
	if alerts[0].notifType != "stock_out" || alerts[1].notifType != "stock_low" {
		t.Errorf("urutan tipe = %q, %q; ingin stock_out lalu stock_low", alerts[0].notifType, alerts[1].notifType)
	}
	for _, a := range alerts {
		switch a.notifType {
		case "stock_out", "stock_low":
		default:
			t.Errorf("tipe %q tidak boleh muncul dari pengecekan stok", a.notifType)
		}
	}
}

func TestColorForStockAlerts(t *testing.T) {
	if got := colorForType("stock_out"); got != "#F44336" {
		t.Errorf("colorForType(stock_out) = %q", got)
	}
	if got := colorForType("stock_low"); got != "#FFC107" {
		t.Errorf("colorForType(stock_low) = %q", got)
	}
}
